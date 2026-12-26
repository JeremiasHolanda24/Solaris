import type { ShipId } from './types';

const MUTE_KEY = 'solaris_muted_v1';
const AUDIO_SETTINGS_KEY = 'solaris_audio_settings_v1';
const MUSIC_CUSTOMIZED_KEY = 'solaris_music_customized_v1';

export interface AudioSettings {
  master: number;
  sfx: number;
  voice: number;
  ui: number;
  music: number;
  monoAudio: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 1,
  sfx: 0.9,
  voice: 0.5,
  ui: 0.85,
  music: 0.7,
  monoAudio: false,
};

export type MusicTrack = 'menu' | 'battle' | 'boss';

const MUSIC_URLS: Record<MusicTrack, string> = {
  menu: '/assets/audio/solaris_menu_theme.mp3',
  battle: '/assets/audio/solaris_battle_theme.mp3',
  boss: '/assets/audio/solaris_boss_theme.mp3',
};
const MENU_MUSIC_FADE_IN_SEC = 1.2;
const MUSIC_CROSSFADE_SEC = 1.2;
const MUSIC_MAX_DECODED_BUFFERS = 2;
const MUSIC_NORMAL_FREQ_HZ = 20000;
const MUSIC_PAUSED_FREQ_HZ = 600;
const MUSIC_PAUSED_GAIN = 0.25;
const MUSIC_UPGRADE_GAIN = 0.25;
const MUSIC_DUCK_GAIN = 0.62;
const MUSIC_REPEAT_DUCK_GAIN = 0.78;
const MUSIC_DUCK_DURATION_SEC = 1.9;

export const SHOT_SAMPLE_GAIN = 0.35;
export const SHOT_MAX_RATIO_TO_MUSIC = 0.6;

const SHOT_SAMPLE_URLS: Partial<Record<ShipId, { normal: string; od: string }>> = {
  SOLARIS: {
    normal: '/assets/audio/shot_solaris_normal.wav',
    od: '/assets/audio/shot_solaris_od.wav',
  },
};

interface MusicSlot {
  track: MusicTrack;
  source: AudioBufferSourceNode;
  envGain: GainNode;
  stopTimer: number | null;
  releaseOnStop: boolean;
}

const PENTATONIC_HZ = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.73];
const OVERDRIVE_NOTES = [440, 554.37, 659.25, 880];
const WAVE_CLEAR_NOTES = [523.25, 659.25, 783.99];
const CHIMES_FULL_HEAL = [783.99, 1046.5];
const CHIMES_PARTIAL_HEAL = [659.25, 987.77];
const CRITICAL_WARN_NOTES = [138.59, 103.83];
const GAME_OVER_NOTES = [392.0, 349.23, 293.66, 220.0];

function clamp01(val: number, fallback = 1): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicModGain: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;

  private muted: boolean = false;
  private temporaryMuted: boolean = false;
  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private saveSettingsTimer: number | null = null;
  private lastHoverTime = 0;
  private lastUiClickTime = 0;
  private pauseHum: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    lfo: OscillatorNode;
    masterGain: GainNode;
  } | null = null;

  private voiceBuffers: Partial<Record<'hullCritical', AudioBuffer>> = {};
  private voiceRawPromises: Partial<Record<'hullCritical', Promise<ArrayBuffer | null>>> = {};
  private voiceLoading = false;
  private uiClickRawPromise: Promise<ArrayBuffer | null> | null = null;
  private uiClickBuffer: AudioBuffer | null = null;
  private uiClickDecodePromise: Promise<AudioBuffer | null> | null = null;
  private uiClickFailed = false;
  private shotSampleGainNode: GainNode | null = null;
  private shotSampleGainValue = SHOT_SAMPLE_GAIN;
  private shotRawPromises: Partial<
    Record<ShipId, { normal: Promise<ArrayBuffer | null>; od: Promise<ArrayBuffer | null> }>
  > = {};
  private shotDecodePromises: Partial<
    Record<ShipId, { normal?: Promise<AudioBuffer | null>; od?: Promise<AudioBuffer | null> }>
  > = {};
  private shotBuffers: Partial<Record<ShipId, { normal?: AudioBuffer; od?: AudioBuffer }>> = {};
  private shotFailed: Partial<Record<ShipId, { normal?: boolean; od?: boolean }>> = {};
  private shotPreloadRequested = new Set<ShipId>();
  private musicBuffers: Partial<Record<MusicTrack, AudioBuffer>> = {};
  private musicBufferOrder: MusicTrack[] = [];
  private musicLoadPromises: Partial<Record<MusicTrack, Promise<AudioBuffer | null>>> = {};
  private musicLoadGen: Record<MusicTrack, number> = { menu: 0, battle: 0, boss: 0 };
  private musicPlayRequestGen = 0;
  private activeMusic: MusicSlot | null = null;
  private fadingMusic: MusicSlot[] = [];
  private wantedMusicTrack: MusicTrack | null = null;
  private wantedMusicFadeSec = 1.0;
  private startingMusicTrack: MusicTrack | null = null;
  private musicPaused = false;
  private musicUpgradeLow = false;
  private musicDuckTimer: number | null = null;
  private activeWarningSource: AudioBufferSourceNode | null = null;
  private cutsceneMasterGain: GainNode | null = null;
  private cutsceneStopNodes: Array<{ stop: (when?: number) => void }> = [];
  private sharedNoiseBuffer: AudioBuffer | null = null;

  // Reusable filter nodes (wired source -> per-call gain -> reusableFilter -> bus)
  private dashFilter: BiquadFilterNode | null = null;
  private pressurizeBpFilter: BiquadFilterNode | null = null;
  private pressurizeLpFilter: BiquadFilterNode | null = null;
  private decompressionBpFilter: BiquadFilterNode | null = null;
  private explosionLpFilter: BiquadFilterNode | null = null;
  private warningLpFilter: BiquadFilterNode | null = null;
  private uiClickBpFilter: BiquadFilterNode | null = null;
  private pauseLpFilter: BiquadFilterNode | null = null;

  private readonly sparkSfxTimes = new Float64Array(3);
  private sparkSfxIdx = 0;
  private lastSparkTriggerMs = -1000;
  private readonly hitSfxTimes = new Float64Array(3);
  private hitSfxIdx = 0;
  private lastHitTriggerMs = -1000;
  private readonly destroySfxTimes = new Float64Array(3);
  private destroySfxIdx = 0;
  private lastDestroyTriggerMs = -1000;
  private lastDamageSfxTime = -1000;
  private lastPressurizeSfxTime = -1000;
  private lastShootTriggerMs = -1000;
  private onPerfMarker?: (marker: 'audioFetch' | 'decodeAudioData') => void;

  private sfxBuffers = new Map<string, AudioBuffer>();
  private sfxBuffersSampleRate = 0;
  private sfxWarmed = false;

  constructor() {
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      this.onPerfMarker?.('audioFetch');
      this.uiClickRawPromise = fetch('/assets/audio/ui_click.mp3')
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this.voiceRawPromises.hullCritical = fetch('/assets/audio/hull_critical.mp3')
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
      const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AudioSettings>;
        const musicCustomized = localStorage.getItem(MUSIC_CUSTOMIZED_KEY) === 'true';
        const shouldMigrateMusic = !musicCustomized && parsed.music === 0.5;
        this.settings = {
          master: clamp01(parsed.master ?? DEFAULT_AUDIO_SETTINGS.master),
          sfx: clamp01(parsed.sfx ?? DEFAULT_AUDIO_SETTINGS.sfx),
          voice: clamp01(parsed.voice ?? DEFAULT_AUDIO_SETTINGS.voice),
          ui: clamp01(parsed.ui ?? DEFAULT_AUDIO_SETTINGS.ui),
          music: shouldMigrateMusic
            ? DEFAULT_AUDIO_SETTINGS.music
            : clamp01(parsed.music ?? DEFAULT_AUDIO_SETTINGS.music, DEFAULT_AUDIO_SETTINGS.music),
          monoAudio:
            typeof parsed.monoAudio === 'boolean'
              ? parsed.monoAudio
              : DEFAULT_AUDIO_SETTINGS.monoAudio,
        };
        if (shouldMigrateMusic) {
          try {
            localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(this.settings));
          } catch {
            // Ignore storage failures
          }
        }
      }
    } catch {
      this.muted = false;
      this.settings = { ...DEFAULT_AUDIO_SETTINGS };
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPerfMarkerCallback(cb?: (marker: 'audioFetch' | 'decodeAudioData') => void): void {
    this.onPerfMarker = cb;
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    if (partial.music !== undefined) {
      try {
        localStorage.setItem(MUSIC_CUSTOMIZED_KEY, 'true');
      } catch {
        // Ignore storage failures
      }
    }
    this.settings = {
      master: clamp01(partial.master ?? this.settings.master),
      sfx: clamp01(partial.sfx ?? this.settings.sfx),
      voice: clamp01(partial.voice ?? this.settings.voice),
      ui: clamp01(partial.ui ?? this.settings.ui),
      music: clamp01(partial.music ?? this.settings.music, DEFAULT_AUDIO_SETTINGS.music),
      monoAudio:
        typeof partial.monoAudio === 'boolean' ? partial.monoAudio : this.settings.monoAudio,
    };
    this.applyBusGains();
    if (this.wantedMusicTrack && this.settings.master > 0.001) {
      this.tryStartMusicPlayback(this.wantedMusicFadeSec);
    }
    if (this.saveSettingsTimer !== null) {
      window.clearTimeout(this.saveSettingsTimer);
    }
    this.saveSettingsTimer = window.setTimeout(() => {
      this.saveSettingsTimer = null;
      try {
        localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(this.settings));
      } catch {
        // Ignore storage failures
      }
    }, 200);
    return { ...this.settings };
  }

  public setMuted(nextMuted: boolean): boolean {
    this.muted = nextMuted;
    if (this.muted) {
      this.stopWarningVoice();
      this.stopPauseHumOscillators();
      this.stopCutsceneAudio();
      this.silenceSfxPools();
    }
    this.applyBusGains();
    if (!this.muted && this.wantedMusicTrack) {
      this.tryStartMusicPlayback(this.wantedMusicFadeSec);
    }
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch {
      // Ignore storage failures
    }
    return this.muted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  public setTemporaryMuted(nextMuted: boolean): void {
    if (this.temporaryMuted === nextMuted) return;
    this.temporaryMuted = nextMuted;
    if (nextMuted) {
      this.stopWarningVoice();
      this.stopPauseHumOscillators();
      this.stopCutsceneAudio();
      this.silenceSfxPools();
      this.applyBusGains();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      this.applyBusGains();
      if (!this.muted && this.settings.master > 0.001 && this.ctx && this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (this.wantedMusicTrack) {
              this.tryStartMusicPlayback(this.wantedMusicFadeSec);
            }
          })
          .catch(() => {});
      } else if (this.wantedMusicTrack) {
        this.tryStartMusicPlayback(this.wantedMusicFadeSec);
      }
    }
  }

  private applyMonoMode(): void {
    if (!this.masterBus) return;
    try {
      if (this.settings.monoAudio) {
        this.masterBus.channelCount = 1;
        this.masterBus.channelCountMode = 'explicit';
        this.masterBus.channelInterpretation = 'speakers';
      } else {
        this.masterBus.channelCount = 2;
        this.masterBus.channelCountMode = 'max';
        this.masterBus.channelInterpretation = 'speakers';
      }
    } catch {
      // Ignore Web Audio channel reconfiguration errors on restricted WebViews
    }
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.masterBus || !this.sfxBus || !this.voiceBus || !this.uiBus || !this.musicBus) return;
    this.applyMonoMode();
    const now = this.ctx.currentTime;
    const masterGain = this.muted || this.temporaryMuted ? 0 : this.settings.master;
    if (masterGain === 0) {
      this.masterBus.gain.cancelScheduledValues(now);
      this.masterBus.gain.setValueAtTime(0, now);
    } else {
      this.masterBus.gain.setTargetAtTime(masterGain, now, 0.015);
    }
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx, now, 0.015);
    this.voiceBus.gain.setTargetAtTime(this.settings.voice, now, 0.015);
    this.uiBus.gain.setTargetAtTime(this.settings.ui, now, 0.015);
    this.musicBus.gain.setTargetAtTime(this.settings.music, now, 0.015);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.voiceBus = this.ctx.createGain();
      this.uiBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.musicDuckGain = this.ctx.createGain();
      this.musicModGain = this.ctx.createGain();
      this.musicFilter = this.ctx.createBiquadFilter();

      const initTime = this.ctx.currentTime;
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.setValueAtTime(
        this.musicPaused ? MUSIC_PAUSED_FREQ_HZ : MUSIC_NORMAL_FREQ_HZ,
        initTime
      );
      this.musicFilter.Q.setValueAtTime(0.7, initTime);
      this.musicModGain.gain.setValueAtTime(this.getMusicModTarget(), initTime);
      this.musicDuckGain.gain.setValueAtTime(1, initTime);

      this.sfxBus.connect(this.masterBus);
      this.voiceBus.connect(this.masterBus);
      this.uiBus.connect(this.masterBus);
      this.musicFilter.connect(this.musicModGain);
      this.musicModGain.connect(this.musicDuckGain);
      this.musicDuckGain.connect(this.musicBus);
      this.musicBus.connect(this.masterBus);
      this.masterBus.connect(this.ctx.destination);
      this.applyMonoMode();

      this.masterBus.gain.setValueAtTime(this.muted ? 0 : this.settings.master, initTime);
      this.sfxBus.gain.setValueAtTime(this.settings.sfx, initTime);
      this.voiceBus.gain.setValueAtTime(this.settings.voice, initTime);
      this.uiBus.gain.setValueAtTime(this.settings.ui, initTime);
      this.musicBus.gain.setValueAtTime(this.settings.music, initTime);
      this.ensureReusableFilters(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.wantedMusicTrack) {
            this.tryStartMusicPlayback(this.wantedMusicFadeSec);
          }
        })
        .catch(() => {});
    } else if (this.wantedMusicTrack) {
      this.tryStartMusicPlayback(this.wantedMusicFadeSec);
    }
    if (!this.voiceLoading) {
      this.preloadHullVoices(this.ctx);
    }
    if (!this.uiClickDecodePromise) {
      this.preloadUiClick(this.ctx);
    }
    this.decodeQueuedShotSamples(this.ctx);
    return this.ctx;
  }

  private ensureReusableFilters(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (!this.dashFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(700, now);
      f.Q.setValueAtTime(1.8, now);
      f.connect(this.getBus('sfx'));
      this.dashFilter = f;
    }
    if (!this.pressurizeBpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(680, now);
      f.Q.setValueAtTime(2.6, now);
      f.connect(this.getBus('sfx'));
      this.pressurizeBpFilter = f;
    }
    if (!this.pressurizeLpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1400, now);
      f.connect(this.getBus('sfx'));
      this.pressurizeLpFilter = f;
    }
    if (!this.decompressionBpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1400, now);
      f.Q.setValueAtTime(2.2, now);
      f.connect(this.getBus('sfx'));
      this.decompressionBpFilter = f;
    }
    if (!this.explosionLpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1800, now);
      f.connect(this.getBus('sfx'));
      this.explosionLpFilter = f;
    }
    if (!this.warningLpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(380, now);
      f.connect(this.getBus('voice'));
      this.warningLpFilter = f;
    }
    if (!this.uiClickBpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(2100, now);
      f.Q.setValueAtTime(3.2, now);
      f.connect(this.getBus('ui'));
      this.uiClickBpFilter = f;
    }
    if (!this.pauseLpFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1400, now);
      f.connect(this.getBus('ui'));
      this.pauseLpFilter = f;
    }
  }

  private silenceSfxPools(): void {
    if (!this.ctx || !this.masterBus) return;
    const now = this.ctx.currentTime;
    this.masterBus.gain.cancelScheduledValues(now);
    this.masterBus.gain.setValueAtTime(0, now);
  }

  private renderSweepIntoSamples(
    out: Float32Array,
    sampleRate: number,
    type: 'sine' | 'triangle' | 'sawtooth' | 'square',
    startFreq: number,
    endFreq: number,
    peakGain: number,
    startOffset: number,
    envDur: number,
    freqDur: number
  ): void {
    const startIdx = Math.max(0, Math.floor(startOffset * sampleRate));
    const totalSamples = Math.max(1, Math.floor(envDur * sampleRate));
    const endIdx = Math.min(out.length, startIdx + totalSamples);
    const freqRatio = Math.max(20, endFreq) / Math.max(20, startFreq);
    const gainRatio = 0.0008 / Math.max(0.0008, peakGain);
    const safeFreqDur = Math.max(0.001, freqDur);
    const fadeSamples = Math.min(totalSamples, Math.max(1, Math.floor(sampleRate * 0.002)));
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const localSample = i - startIdx;
      const t = localSample / sampleRate;
      const fFrac = Math.min(1, t / safeFreqDur);
      const freq = Math.max(20, startFreq) * Math.pow(freqRatio, fFrac);
      phase += freq / sampleRate;
      phase -= Math.floor(phase);

      let wave: number;
      if (type === 'sine') {
        wave = Math.sin(phase * Math.PI * 2);
      } else if (type === 'triangle') {
        const shifted = phase + 0.25;
        wave = 4 * Math.abs(shifted - Math.floor(shifted) - 0.5) - 1;
      } else if (type === 'sawtooth') {
        wave = 2 * (phase - Math.floor(phase + 0.5));
      } else {
        wave = phase < 0.5 ? 1 : -1;
      }

      let env = Math.max(0.0008, peakGain) * Math.pow(gainRatio, t / envDur);
      const rem = endIdx - 1 - i;
      if (rem < fadeSamples) {
        env *= rem / fadeSamples;
      }
      out[i] += wave * env;
    }
  }

  private renderExplosionNoiseIntoSamples(
    out: Float32Array,
    sampleRate: number,
    peakGain: number,
    startOffset: number,
    dur: number,
    startCutoffHz: number,
    endCutoffHz: number,
    seed: number,
    crackleAmount = 0
  ): void {
    const startIdx = Math.max(0, Math.floor(startOffset * sampleRate));
    const totalSamples = Math.max(1, Math.floor(dur * sampleRate));
    const endIdx = Math.min(out.length, startIdx + totalSamples);
    const attackSamples = Math.max(1, Math.floor(sampleRate * 0.002));
    const fadeSamples = Math.min(totalSamples, Math.max(1, Math.floor(sampleRate * 0.008)));
    const cutoffRatio = Math.max(60, endCutoffHz) / Math.max(60, startCutoffHz);
    const gainRatio = 0.001 / Math.max(0.001, peakGain);
    let rng = seed >>> 0 || 0x9e3779b9;
    let lp1 = 0;
    let lp2 = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const local = i - startIdx;
      const t = local / sampleRate;
      const frac = local / totalSamples;

      // Deterministic xorshift32 white noise
      rng ^= rng << 13;
      rng ^= rng >>> 17;
      rng ^= rng << 5;
      const white = ((rng >>> 0) / 0xffffffff) * 2 - 1;

      const cutoff = Math.max(60, startCutoffHz) * Math.pow(cutoffRatio, Math.pow(frac, 0.72));
      const coeff = 1 - Math.exp((-2 * Math.PI * cutoff) / sampleRate);
      lp1 += (white - lp1) * coeff;
      lp2 += (lp1 - lp2) * coeff;

      let env = Math.max(0.001, peakGain) * Math.pow(gainRatio, frac);
      if (local < attackSamples) {
        env *= local / attackSamples;
      }
      const rem = endIdx - 1 - i;
      if (rem < fadeSamples) {
        env *= rem / fadeSamples;
      }

      const crackle =
        crackleAmount > 0 && t > 0.015 && (rng & 0xff) < 6 ? 1 + crackleAmount * 1.4 : 1;
      out[i] += (lp2 * 0.78 + white * 0.22 * (1 - frac) * (1 - frac)) * env * crackle;
    }
  }

  private getOrBuildSfxBuffer(ctx: AudioContext, key: string): AudioBuffer {
    if (this.sfxBuffersSampleRate !== ctx.sampleRate) {
      this.sfxBuffers.clear();
      this.sfxBuffersSampleRate = ctx.sampleRate;
      this.sfxWarmed = false;
    }
    const existing = this.sfxBuffers.get(key);
    if (existing) return existing;

    const sr = ctx.sampleRate;
    let totalDur = 0.1;

    if (key === 'shoot_normal' || key === 'shoot_od') {
      totalDur = 0.095;
    } else if (key === 'hit_light' || key === 'hit_heavy') {
      totalDur = 0.07;
    } else if (key === 'destroy_small') {
      totalDur = 0.195;
    } else if (key === 'destroy_medium') {
      totalDur = 0.315;
    } else if (key === 'destroy_large') {
      totalDur = 0.485;
    } else if (key === 'telegraph') {
      totalDur = 0.18;
    } else if (key.startsWith('spark_chord_')) {
      totalDur = 0.13;
    } else if (key.startsWith('spark_')) {
      totalDur = 0.115;
    }

    const buffer = ctx.createBuffer(1, Math.max(2, Math.ceil(totalDur * sr)), sr);
    const data = buffer.getChannelData(0);

    if (key === 'shoot_normal') {
      this.renderSweepIntoSamples(data, sr, 'triangle', 620, 190, 0.06, 0, 0.09, 0.085);
    } else if (key === 'shoot_od') {
      this.renderSweepIntoSamples(data, sr, 'sawtooth', 760, 190, 0.075, 0, 0.09, 0.085);
    } else if (key === 'hit_light') {
      this.renderSweepIntoSamples(data, sr, 'square', 340, 85, 0.045, 0, 0.065, 0.06);
    } else if (key === 'hit_heavy') {
      this.renderSweepIntoSamples(data, sr, 'square', 240, 85, 0.07, 0, 0.065, 0.06);
    } else if (key === 'destroy_small' || key === 'destroy_medium' || key === 'destroy_large') {
      const isLarge = key === 'destroy_large';
      const isMedium = key === 'destroy_medium';
      const dur = isLarge ? 0.47 : isMedium ? 0.3 : 0.185;
      const startFreq = isLarge ? 130 : isMedium ? 175 : 240;
      const endFreq = isLarge ? 30 : isMedium ? 40 : 52;
      const subGain = isLarge ? 0.28 : isMedium ? 0.22 : 0.16;
      const noiseGain = isLarge ? 0.34 : isMedium ? 0.26 : 0.2;
      const startCutoff = isLarge ? 2100 : isMedium ? 2500 : 3200;
      const endCutoff = isLarge ? 130 : isMedium ? 220 : 420;
      const seed = isLarge ? 0x51a7b3 : isMedium ? 0x3c91ef : 0x71d4a1;

      // Low-end hull detonation punch
      this.renderSweepIntoSamples(data, sr, 'sine', startFreq, endFreq, subGain, 0, dur, dur * 0.92);
      // Filtered blast wave & debris crunch
      this.renderExplosionNoiseIntoSamples(
        data,
        sr,
        noiseGain,
        0,
        dur * 0.96,
        startCutoff,
        endCutoff,
        seed,
        isLarge ? 0.8 : isMedium ? 0.45 : 0.15
      );
      // Brief metallic hull snap
      this.renderSweepIntoSamples(
        data,
        sr,
        'triangle',
        isLarge ? 390 : isMedium ? 520 : 660,
        isLarge ? 95 : isMedium ? 140 : 210,
        isLarge ? 0.085 : 0.06,
        0,
        isLarge ? 0.2 : isMedium ? 0.12 : 0.08,
        isLarge ? 0.18 : 0.09
      );
      // Secondary delayed crackle burst for heavy hulls
      if (isLarge) {
        this.renderExplosionNoiseIntoSamples(
          data,
          sr,
          0.16,
          0.09,
          0.32,
          1400,
          110,
          0x8f22c7,
          0.6
        );
      }
      // Gentle soft-clip so layered bursts stay punchy without digital clipping
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.tanh(data[i] * 1.35) * 0.78;
      }
    } else if (key === 'telegraph') {
      this.renderSweepIntoSamples(data, sr, 'sine', 320, 640, 0.035, 0, 0.17, 0.16);
    } else if (key.startsWith('spark_chord_')) {
      const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Number(key.slice(12)) || 0));
      const freq = PENTATONIC_HZ[idx];
      const harmFreq = PENTATONIC_HZ[Math.min(idx + 2, PENTATONIC_HZ.length - 1)];
      this.renderSweepIntoSamples(data, sr, 'sine', freq, freq * 1.25, 0.072, 0, 0.11, 0.09);
      this.renderSweepIntoSamples(
        data,
        sr,
        'triangle',
        harmFreq,
        harmFreq * 1.2,
        0.042,
        0.015,
        0.11,
        0.095
      );
    } else if (key.startsWith('spark_')) {
      const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Number(key.slice(6)) || 0));
      const freq = PENTATONIC_HZ[idx];
      this.renderSweepIntoSamples(data, sr, 'sine', freq, freq * 1.25, 0.065, 0, 0.11, 0.09);
    }

    this.sfxBuffers.set(key, buffer);
    return buffer;
  }

  private playSfxBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    playbackRate = 1,
    gainScale = 1
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (playbackRate !== 1) {
      src.playbackRate.value = playbackRate;
    }
    if (gainScale !== 1) {
      let gainNode = this.shotSampleGainNode;
      if (!gainNode) {
        gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(gainScale, ctx.currentTime);
        gainNode.connect(this.getBus('sfx'));
        this.shotSampleGainNode = gainNode;
        this.shotSampleGainValue = gainScale;
      } else if (this.shotSampleGainValue !== gainScale) {
        gainNode.gain.setValueAtTime(gainScale, ctx.currentTime);
        this.shotSampleGainValue = gainScale;
      }
      src.connect(gainNode);
    } else {
      src.connect(this.getBus('sfx'));
    }
    src.start(ctx.currentTime);
  }

  public warmUp(allowCreate = false): void {
    if (this.muted || this.settings.master <= 0.001) return;
    const ctx = allowCreate ? this.ensureContext() : this.ctx;
    if (!ctx) return;
    this.ensureReusableFilters(ctx);
    this.getSharedNoiseBuffer(ctx);
    if (!this.sfxWarmed || this.sfxBuffersSampleRate !== ctx.sampleRate) {
      const keys = [
        'shoot_normal',
        'shoot_od',
        'hit_light',
        'hit_heavy',
        'destroy_small',
        'destroy_medium',
        'destroy_large',
        'telegraph',
      ];
      for (let i = 0; i < keys.length; i++) {
        this.getOrBuildSfxBuffer(ctx, keys[i]);
      }
      for (let i = 0; i < PENTATONIC_HZ.length; i++) {
        this.getOrBuildSfxBuffer(ctx, `spark_${i}`);
        this.getOrBuildSfxBuffer(ctx, `spark_chord_${i}`);
      }
      // Silent zero-gain AudioBufferSourceNode warmup to initialize WebAudio graph path
      const warmupSrc = ctx.createBufferSource();
      warmupSrc.buffer = this.getOrBuildSfxBuffer(ctx, 'hit_light');
      const silentGain = ctx.createGain();
      silentGain.gain.setValueAtTime(0, ctx.currentTime);
      warmupSrc.connect(silentGain);
      silentGain.connect(this.getBus('sfx'));
      warmupSrc.start(ctx.currentTime);
      this.sfxWarmed = true;
    }
    if (!this.voiceLoading) {
      this.preloadHullVoices(ctx);
    }
    if (!this.uiClickDecodePromise) {
      this.preloadUiClick(ctx);
    }
    this.decodeQueuedShotSamples(ctx);
  }

  private getSharedNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.sharedNoiseBuffer && this.sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.sharedNoiseBuffer;
    }
    const bufferSize = Math.floor(ctx.sampleRate * 1.6);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.sharedNoiseBuffer = buffer;
    return buffer;
  }

  private getBus(channel: 'sfx' | 'voice' | 'ui'): AudioNode {
    if (channel === 'sfx' && this.sfxBus) return this.sfxBus;
    if (channel === 'voice' && this.voiceBus) return this.voiceBus;
    if (channel === 'ui' && this.uiBus) return this.uiBus;
    return this.ctx!.destination;
  }

  private preloadHullVoices(ctx: AudioContext): void {
    this.voiceLoading = true;
    const urls: Record<'hullCritical', string> = {
      hullCritical: '/assets/audio/hull_critical.mp3',
    };

    (Object.keys(urls) as Array<keyof typeof urls>).forEach((key) => {
      const url = urls[key];
      if (!url) return;
      const rawPromise =
        this.voiceRawPromises[key] ??
        (() => {
          this.onPerfMarker?.('audioFetch');
          return fetch(url)
            .then((res) => (res.ok ? res.arrayBuffer() : null))
            .catch(() => null);
        })();
      rawPromise
        .then((buf) => {
          if (!buf) return null;
          this.onPerfMarker?.('decodeAudioData');
          return ctx.decodeAudioData(buf.slice(0));
        })
        .then((decoded) => {
          if (decoded) {
            this.voiceBuffers[key] = decoded;
          }
        })
        .catch(() => {
          // Ignore failed audio decode
        });
    });
  }

  private preloadUiClick(ctx: AudioContext): void {
    const rawPromise =
      this.uiClickRawPromise ??
      (() => {
        this.onPerfMarker?.('audioFetch');
        return fetch('/assets/audio/ui_click.mp3')
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null);
      })();

    this.uiClickDecodePromise = rawPromise
      .then((buf) => {
        if (!buf) return null;
        this.onPerfMarker?.('decodeAudioData');
        return ctx.decodeAudioData(buf.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.uiClickBuffer = decoded;
          this.uiClickFailed = false;
        } else {
          this.uiClickFailed = true;
        }
        return decoded;
      })
      .catch(() => {
        this.uiClickFailed = true;
        return null;
      });
  }

  public preloadShotSamples(shipId: ShipId): void {
    const urls = SHOT_SAMPLE_URLS[shipId];
    if (!urls) return;
    this.shotPreloadRequested.add(shipId);

    if (typeof fetch === 'function' && !this.shotRawPromises[shipId]) {
      const fetchRaw = (url: string): Promise<ArrayBuffer | null> => {
        this.onPerfMarker?.('audioFetch');
        return fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null);
      };
      this.shotRawPromises[shipId] = {
        normal: fetchRaw(urls.normal),
        od: fetchRaw(urls.od),
      };
    }

    if (this.ctx) {
      this.decodeShotSamplesForShip(this.ctx, shipId);
    }
  }

  private decodeQueuedShotSamples(ctx: AudioContext): void {
    if (this.shotPreloadRequested.size === 0) return;
    for (const shipId of this.shotPreloadRequested) {
      this.decodeShotSamplesForShip(ctx, shipId);
    }
  }

  private decodeShotSamplesForShip(ctx: AudioContext, shipId: ShipId): void {
    const rawSet = this.shotRawPromises[shipId];
    if (!rawSet) return;
    let decodeSet = this.shotDecodePromises[shipId];
    if (!decodeSet) {
      decodeSet = {};
      this.shotDecodePromises[shipId] = decodeSet;
    }
    let bufferSet = this.shotBuffers[shipId];
    if (!bufferSet) {
      bufferSet = {};
      this.shotBuffers[shipId] = bufferSet;
    }
    let failedSet = this.shotFailed[shipId];
    if (!failedSet) {
      failedSet = {};
      this.shotFailed[shipId] = failedSet;
    }

    const decodeVariant = (variant: 'normal' | 'od') => {
      if (bufferSet[variant] || decodeSet[variant] || failedSet[variant]) return;
      decodeSet[variant] = rawSet[variant]
        .then((buf) => {
          if (!buf) return null;
          this.onPerfMarker?.('decodeAudioData');
          return ctx.decodeAudioData(buf.slice(0));
        })
        .then((decoded) => {
          if (decoded) {
            bufferSet[variant] = decoded;
          } else {
            failedSet[variant] = true;
          }
          return decoded;
        })
        .catch(() => {
          failedSet[variant] = true;
          return null;
        });
    };

    decodeVariant('normal');
    decodeVariant('od');
  }

  private getMusicModTarget(): number {
    return Math.min(
      this.musicPaused ? MUSIC_PAUSED_GAIN : 1,
      this.musicUpgradeLow ? MUSIC_UPGRADE_GAIN : 1
    );
  }

  private getMusicInputNode(): AudioNode | null {
    return this.musicFilter ?? this.musicBus;
  }

  private touchBufferOrder(track: MusicTrack): void {
    const idx = this.musicBufferOrder.indexOf(track);
    if (idx !== -1) {
      this.musicBufferOrder.splice(idx, 1);
    }
    this.musicBufferOrder.push(track);
  }

  private isTrackInUse(track: MusicTrack): boolean {
    if (this.activeMusic?.track === track) return true;
    for (let i = 0; i < this.fadingMusic.length; i++) {
      if (this.fadingMusic[i].track === track) return true;
    }
    return false;
  }

  private releaseTrackBuffer(track: MusicTrack, forceIfFading = false): void {
    if (this.activeMusic?.track === track) return;
    for (let i = 0; i < this.fadingMusic.length; i++) {
      if (this.fadingMusic[i].track === track) {
        this.fadingMusic[i].releaseOnStop = true;
        if (!forceIfFading) return;
      }
    }
    this.musicLoadGen[track] += 1;
    delete this.musicBuffers[track];
    delete this.musicLoadPromises[track];
    const idx = this.musicBufferOrder.indexOf(track);
    if (idx !== -1) {
      this.musicBufferOrder.splice(idx, 1);
    }
  }

  private enforceMusicBufferLimit(keepTrack?: MusicTrack): void {
    while (this.musicBufferOrder.length > MUSIC_MAX_DECODED_BUFFERS) {
      let evictIndex = -1;
      for (let i = 0; i < this.musicBufferOrder.length; i++) {
        const candidate = this.musicBufferOrder[i];
        if (candidate === keepTrack) continue;
        if (candidate === this.wantedMusicTrack) continue;
        if (this.isTrackInUse(candidate)) continue;
        evictIndex = i;
        break;
      }
      if (evictIndex === -1) break;
      const evictTrack = this.musicBufferOrder[evictIndex];
      this.musicBufferOrder.splice(evictIndex, 1);
      this.musicLoadGen[evictTrack] += 1;
      delete this.musicBuffers[evictTrack];
      delete this.musicLoadPromises[evictTrack];
    }
  }

  private loadMusicBuffer(ctx: AudioContext, track: MusicTrack): Promise<AudioBuffer | null> {
    const cached = this.musicBuffers[track];
    if (cached) {
      this.touchBufferOrder(track);
      return Promise.resolve(cached);
    }
    const existing = this.musicLoadPromises[track];
    if (existing) {
      return existing;
    }
    if (typeof fetch !== 'function') {
      return Promise.resolve(null);
    }
    const gen = this.musicLoadGen[track];
    this.onPerfMarker?.('audioFetch');
    const promise = fetch(MUSIC_URLS[track])
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((raw) => {
        if (!raw || gen !== this.musicLoadGen[track]) return null;
        this.onPerfMarker?.('decodeAudioData');
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (gen !== this.musicLoadGen[track]) return null;
        if (decoded) {
          this.musicBuffers[track] = decoded;
          this.touchBufferOrder(track);
          this.enforceMusicBufferLimit(track);
          return decoded;
        }
        delete this.musicLoadPromises[track];
        return null;
      })
      .catch(() => {
        if (gen === this.musicLoadGen[track]) {
          delete this.musicLoadPromises[track];
        }
        return null;
      });
    this.musicLoadPromises[track] = promise;
    return promise;
  }

  private clearSlotStopTimer(slot: MusicSlot): void {
    if (slot.stopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(slot.stopTimer);
    }
    slot.stopTimer = null;
  }

  private teardownMusicSlot(slot: MusicSlot): void {
    this.clearSlotStopTimer(slot);
    if (this.activeMusic === slot) {
      this.activeMusic = null;
    }
    const fadeIdx = this.fadingMusic.indexOf(slot);
    if (fadeIdx !== -1) {
      this.fadingMusic.splice(fadeIdx, 1);
    }
    try {
      slot.source.stop();
    } catch {
      // Ignore if already stopped
    }
    try {
      slot.source.disconnect();
    } catch {
      // Ignore disconnect error
    }
    try {
      slot.envGain.disconnect();
    } catch {
      // Ignore disconnect error
    }
    if (slot.releaseOnStop && slot.track !== this.wantedMusicTrack) {
      this.releaseTrackBuffer(slot.track);
    }
  }

  private fadeOutSlot(slot: MusicSlot, fadeSec: number, releaseOnStop: boolean): void {
    this.clearSlotStopTimer(slot);
    slot.releaseOnStop = slot.releaseOnStop || releaseOnStop;
    if (this.activeMusic === slot) {
      this.activeMusic = null;
    }
    if (this.fadingMusic.indexOf(slot) === -1) {
      this.fadingMusic.push(slot);
    }

    const ctx = this.ctx;
    if (ctx && fadeSec > 0 && ctx.state === 'running') {
      const now = ctx.currentTime;
      const env = slot.envGain;
      env.gain.cancelScheduledValues(now);
      env.gain.setValueAtTime(env.gain.value, now);
      env.gain.linearRampToValueAtTime(0, now + fadeSec);
      slot.stopTimer = window.setTimeout(() => {
        slot.stopTimer = null;
        this.teardownMusicSlot(slot);
      }, Math.ceil(fadeSec * 1000) + 40);
    } else {
      this.teardownMusicSlot(slot);
    }
  }

  private startMusicSlot(track: MusicTrack, buffer: AudioBuffer, fadeInSec: number): void {
    const ctx = this.ctx;
    const inputNode = this.getMusicInputNode();
    if (!ctx || !inputNode || ctx.state !== 'running') return;

    // Crossfade out the previous active track (if any) and release its buffer afterward
    if (this.activeMusic && this.activeMusic.track !== track) {
      const crossSec = fadeInSec > 0 ? MUSIC_CROSSFADE_SEC : 0;
      this.fadeOutSlot(this.activeMusic, crossSec, true);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const env = ctx.createGain();
    const now = ctx.currentTime;
    if (fadeInSec > 0) {
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(1, now + fadeInSec);
    } else {
      env.gain.setValueAtTime(1, now);
    }

    src.connect(env);
    env.connect(inputNode);
    src.start(now);

    this.activeMusic = {
      track,
      source: src,
      envGain: env,
      stopTimer: null,
      releaseOnStop: false,
    };

    // Keep at most 2 buffers in memory; release non-active tracks when returning to menu
    if (track === 'menu') {
      this.releaseTrackBuffer('battle');
      this.releaseTrackBuffer('boss');
    } else {
      this.enforceMusicBufferLimit(track);
    }
  }

  private tryStartMusicPlayback(fadeSec: number): void {
    const track = this.wantedMusicTrack;
    if (!track) return;
    if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return;
    const ctx = this.ctx;
    const inputNode = this.getMusicInputNode();
    if (!ctx || !inputNode || ctx.state !== 'running') return;

    // Already playing this track as active
    if (this.activeMusic && this.activeMusic.track === track) {
      if (this.activeMusic.stopTimer !== null) {
        this.clearSlotStopTimer(this.activeMusic);
        this.activeMusic.releaseOnStop = false;
        const now = ctx.currentTime;
        const env = this.activeMusic.envGain;
        env.gain.cancelScheduledValues(now);
        env.gain.setValueAtTime(env.gain.value, now);
        env.gain.linearRampToValueAtTime(1, now + Math.max(0.2, fadeSec));
      }
      return;
    }

    // If this track is currently fading out, seamlessly bring it back to active
    const fadingIdx = this.fadingMusic.findIndex((s) => s.track === track);
    if (fadingIdx !== -1) {
      const slot = this.fadingMusic.splice(fadingIdx, 1)[0];
      this.clearSlotStopTimer(slot);
      slot.releaseOnStop = false;
      const crossSec = fadeSec > 0 ? MUSIC_CROSSFADE_SEC : 0;
      if (this.activeMusic) {
        this.fadeOutSlot(this.activeMusic, crossSec, true);
      }
      this.activeMusic = slot;
      const now = ctx.currentTime;
      slot.envGain.gain.cancelScheduledValues(now);
      slot.envGain.gain.setValueAtTime(slot.envGain.gain.value, now);
      slot.envGain.gain.linearRampToValueAtTime(1, now + Math.max(0.2, fadeSec));
      return;
    }

    if (this.startingMusicTrack === track) return;
    this.startingMusicTrack = track;
    const reqGen = this.musicPlayRequestGen;
    const loadGen = this.musicLoadGen[track];

    // Fast path when buffer is already decoded/preloaded: avoid microtask delay
    const cached = this.musicBuffers[track];
    if (cached) {
      this.startingMusicTrack = null;
      this.touchBufferOrder(track);
      const effectiveFade = this.activeMusic ? MUSIC_CROSSFADE_SEC : fadeSec;
      this.startMusicSlot(track, cached, effectiveFade);
      return;
    }

    void this.loadMusicBuffer(ctx, track).then((buffer) => {
      if (this.startingMusicTrack === track && reqGen === this.musicPlayRequestGen) {
        this.startingMusicTrack = null;
      }
      if (reqGen !== this.musicPlayRequestGen || loadGen !== this.musicLoadGen[track]) return;
      if (!buffer || this.wantedMusicTrack !== track) return;
      if (this.activeMusic?.track === track) return;
      if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return;
      if (!this.ctx || !this.getMusicInputNode() || this.ctx.state !== 'running') return;

      const effectiveFade = this.activeMusic ? MUSIC_CROSSFADE_SEC : fadeSec;
      this.startMusicSlot(track, buffer, effectiveFade);
    });
  }

  public preloadMusic(track: MusicTrack): void {
    if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return;
    if (!this.ctx) return;
    void this.loadMusicBuffer(this.ctx, track);
  }

  public playMusic(track: MusicTrack, fadeSec = 1.0): void {
    if (this.wantedMusicTrack === track) {
      if (this.activeMusic?.track === track || this.startingMusicTrack === track) {
        return;
      }
      if (!this.ctx || this.ctx.state !== 'running') {
        return;
      }
      this.wantedMusicFadeSec = fadeSec;
      this.tryStartMusicPlayback(fadeSec);
      return;
    }

    this.wantedMusicTrack = track;
    this.wantedMusicFadeSec = fadeSec;
    this.musicPlayRequestGen += 1;
    this.startingMusicTrack = null;

    if (track === 'menu') {
      this.releaseTrackBuffer('battle');
      this.releaseTrackBuffer('boss');
    }

    // Never force-create/resume an AudioContext before user gesture; wait for unlock()/resume()
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.tryStartMusicPlayback(fadeSec);
  }

  public stopMusic(fadeSec = 0.6, releaseTracks = false): void {
    this.wantedMusicTrack = null;
    this.musicPlayRequestGen += 1;
    this.startingMusicTrack = null;

    if (this.activeMusic) {
      this.fadeOutSlot(this.activeMusic, fadeSec, releaseTracks);
    }
    if (releaseTracks) {
      for (let i = 0; i < this.fadingMusic.length; i++) {
        this.fadingMusic[i].releaseOnStop = true;
      }
      this.releaseTrackBuffer('menu');
      this.releaseTrackBuffer('battle');
      this.releaseTrackBuffer('boss');
    }
  }

  public startMenuMusic(): void {
    this.playMusic('menu', MENU_MUSIC_FADE_IN_SEC);
  }

  public stopMenuMusic(fadeSec = 0.6, releaseBuffer = false): void {
    if (this.wantedMusicTrack === 'menu') {
      this.wantedMusicTrack = null;
      this.musicPlayRequestGen += 1;
      this.startingMusicTrack = null;
    }
    if (this.activeMusic?.track === 'menu') {
      this.fadeOutSlot(this.activeMusic, fadeSec, releaseBuffer);
    }
    if (releaseBuffer) {
      this.releaseTrackBuffer('menu');
    }
  }

  public setMusicPaused(paused: boolean): void {
    if (this.musicPaused === paused) return;
    this.musicPaused = paused;
    const ctx = this.ctx;
    if (!ctx || !this.musicFilter || !this.musicModGain) return;
    const now = ctx.currentTime;
    const dur = paused ? 0.2 : 0.3;
    const targetFreq = paused ? MUSIC_PAUSED_FREQ_HZ : MUSIC_NORMAL_FREQ_HZ;
    const targetGain = this.getMusicModTarget();

    this.musicFilter.frequency.cancelScheduledValues(now);
    this.musicFilter.frequency.setValueAtTime(this.musicFilter.frequency.value, now);
    this.musicFilter.frequency.linearRampToValueAtTime(targetFreq, now + dur);

    this.musicModGain.gain.cancelScheduledValues(now);
    this.musicModGain.gain.setValueAtTime(this.musicModGain.gain.value, now);
    this.musicModGain.gain.linearRampToValueAtTime(targetGain, now + dur);
  }

  public setMusicUpgradeLow(low: boolean): void {
    if (this.musicUpgradeLow === low) return;
    this.musicUpgradeLow = low;
    const ctx = this.ctx;
    if (!ctx || !this.musicModGain) return;
    const now = ctx.currentTime;
    const dur = low ? 0.4 : 0.5;
    const targetGain = this.getMusicModTarget();

    this.musicModGain.gain.cancelScheduledValues(now);
    this.musicModGain.gain.setValueAtTime(this.musicModGain.gain.value, now);
    this.musicModGain.gain.linearRampToValueAtTime(targetGain, now + dur);
  }

  public duckMusic(factor = MUSIC_DUCK_GAIN, durationSec = MUSIC_DUCK_DURATION_SEC): void {
    if (this.musicDuckTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.musicDuckTimer);
      this.musicDuckTimer = null;
    }
    const ctx = this.ctx;
    const duckGain = this.musicDuckGain;
    if (!ctx || !duckGain || ctx.state !== 'running') return;
    if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return;

    const now = ctx.currentTime;
    const safeFactor = clamp01(factor, MUSIC_DUCK_GAIN);
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setValueAtTime(duckGain.gain.value, now);
    duckGain.gain.linearRampToValueAtTime(safeFactor, now + 0.2);

    this.musicDuckTimer = window.setTimeout(() => {
      this.musicDuckTimer = null;
      if (!this.ctx || !this.musicDuckGain) return;
      const t = this.ctx.currentTime;
      this.musicDuckGain.gain.cancelScheduledValues(t);
      this.musicDuckGain.gain.setValueAtTime(this.musicDuckGain.gain.value, t);
      this.musicDuckGain.gain.linearRampToValueAtTime(1, t + 0.6);
    }, Math.max(200, Math.round(durationSec * 1000)));
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'running' && this.wantedMusicTrack) {
      this.tryStartMusicPlayback(this.wantedMusicFadeSec);
    }
  }

  public async suspend(): Promise<void> {
    this.stopWarningVoice();
    this.stopPauseHumOscillators();
    this.silenceSfxPools();
    if (this.ctx && this.ctx.state === 'running') {
      try {
        await this.ctx.suspend();
      } catch {
        // Ignore suspend error
      }
    }
  }

  public async resume(): Promise<void> {
    if (this.muted || this.temporaryMuted || this.settings.master <= 0.001) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume error
      }
    }
    if (this.ctx && this.ctx.state === 'running' && this.wantedMusicTrack) {
      this.tryStartMusicPlayback(this.wantedMusicFadeSec);
    }
  }

  private getEffectiveShotGain(): number {
    const musicActive =
      !this.muted &&
      !this.temporaryMuted &&
      this.settings.music > 0.001 &&
      this.activeMusic !== null &&
      !this.musicPaused &&
      !this.musicUpgradeLow;
    if (!musicActive || this.settings.sfx <= 0.001) {
      return SHOT_SAMPLE_GAIN;
    }
    return Math.min(
      SHOT_SAMPLE_GAIN,
      SHOT_MAX_RATIO_TO_MUSIC * (this.settings.music / this.settings.sfx)
    );
  }

  public playShoot(overdrive: boolean, shipId?: ShipId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastShootTriggerMs < 42) {
      return;
    }
    this.lastShootTriggerMs = perfNow;

    const gainScale = this.getEffectiveShotGain();
    const rate = 0.96 + Math.random() * 0.08;
    const sampleSet = shipId ? this.shotBuffers[shipId] : undefined;
    const sampleBuffer = sampleSet ? (overdrive ? sampleSet.od : sampleSet.normal) : undefined;
    if (sampleBuffer) {
      this.playSfxBuffer(ctx, sampleBuffer, rate, gainScale);
      return;
    }

    const buffer = this.getOrBuildSfxBuffer(ctx, overdrive ? 'shoot_od' : 'shoot_normal');
    this.playSfxBuffer(ctx, buffer, rate, gainScale);
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    if (this.dashFilter) {
      gain.connect(this.dashFilter);
    } else {
      gain.connect(this.getBus('sfx'));
    }

    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playHit(heavy: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastHitTriggerMs < 30) {
      return;
    }
    const oldest = this.hitSfxTimes[this.hitSfxIdx];
    if (oldest > 0 && perfNow - oldest < 70) {
      return;
    }
    this.lastHitTriggerMs = perfNow;
    this.hitSfxTimes[this.hitSfxIdx] = perfNow;
    this.hitSfxIdx = (this.hitSfxIdx + 1) % 3;

    const buffer = this.getOrBuildSfxBuffer(ctx, heavy ? 'hit_heavy' : 'hit_light');
    this.playSfxBuffer(ctx, buffer);
  }

  public playEnemyDestroy(size: 'small' | 'medium' | 'large'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastDestroyTriggerMs < 30) {
      return;
    }
    const oldest = this.destroySfxTimes[this.destroySfxIdx];
    if (oldest > 0 && perfNow - oldest < 200) {
      return;
    }
    this.lastDestroyTriggerMs = perfNow;
    this.destroySfxTimes[this.destroySfxIdx] = perfNow;
    this.destroySfxIdx = (this.destroySfxIdx + 1) % 3;

    const key =
      size === 'large'
        ? 'destroy_large'
        : size === 'medium'
          ? 'destroy_medium'
          : 'destroy_small';
    const buffer = this.getOrBuildSfxBuffer(ctx, key);
    const rate = 0.91 + Math.random() * 0.18;
    this.playSfxBuffer(ctx, buffer, rate);
  }

  public playBossExplosion(isMainBoss: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = isMainBoss ? 0.88 : 0.62;

    // Deep resonant bass boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMainBoss ? 120 : 140, now);
    sub.frequency.exponentialRampToValueAtTime(isMainBoss ? 24 : 32, now + dur);

    subGain.gain.setValueAtTime(isMainBoss ? 0.3 : 0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);

    sub.connect(subGain);
    subGain.connect(this.getBus('sfx'));
    sub.start(now);
    sub.stop(now + dur + 0.06);

    // Sweeping filtered blast roar (reuses shared noise buffer & filter)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSharedNoiseBuffer(ctx);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isMainBoss ? 0.24 : 0.19, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(nGain);
    if (this.explosionLpFilter) {
      this.explosionLpFilter.frequency.cancelScheduledValues(now);
      this.explosionLpFilter.frequency.setValueAtTime(isMainBoss ? 2200 : 1900, now);
      this.explosionLpFilter.frequency.exponentialRampToValueAtTime(110, now + dur);
      nGain.connect(this.explosionLpFilter);
    } else {
      nGain.connect(this.getBus('sfx'));
    }
    noise.start(now, 0, dur + 0.03);

    // Staggered secondary hull collapse thump
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(isMainBoss ? 440 : 380, now + 0.06);
    snap.frequency.exponentialRampToValueAtTime(75, now + 0.45);
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.setValueAtTime(isMainBoss ? 0.1 : 0.075, now + 0.06);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    snap.connect(snapGain);
    snapGain.connect(this.getBus('sfx'));
    snap.start(now);
    snap.stop(now + 0.5);
  }

  public playSparkPickup(combo: number, count = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastSparkTriggerMs < 30) {
      return;
    }
    const oldest = this.sparkSfxTimes[this.sparkSfxIdx];
    if (oldest > 0 && perfNow - oldest < 120) {
      return;
    }
    this.lastSparkTriggerMs = perfNow;
    this.sparkSfxTimes[this.sparkSfxIdx] = perfNow;
    this.sparkSfxIdx = (this.sparkSfxIdx + 1) % 3;

    const idx = Math.min(Math.max(0, combo - 1), PENTATONIC_HZ.length - 1);
    const key = count > 1 ? `spark_chord_${idx}` : `spark_${idx}`;
    const buffer = this.getOrBuildSfxBuffer(ctx, key);
    this.playSfxBuffer(ctx, buffer);
  }

  public playTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const buffer = this.getOrBuildSfxBuffer(ctx, 'telegraph');
    this.playSfxBuffer(ctx, buffer);
  }

  public playOverdrive(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < OVERDRIVE_NOTES.length; i++) {
      const freq = OVERDRIVE_NOTES[i];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(gain);
      gain.connect(this.getBus('sfx'));
      osc.start(t);
      osc.stop(t + 0.34);
    }
  }

  public playPlayerDamage(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastDamageSfxTime < 60) return;
    this.lastDamageSfxTime = perfNow;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.getBus('sfx'));

    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playWaveClear(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < WAVE_CLEAR_NOTES.length; i++) {
      const freq = WAVE_CLEAR_NOTES[i];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.getBus('sfx'));
      osc.start(t);
      osc.stop(t + 0.37);
    }
  }

  public playHullPressurize(isFullHeal = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastPressurizeSfxTime < 90) return;
    this.lastPressurizeSfxTime = perfNow;

    const now = ctx.currentTime;
    const dur = 0.85;

    // 1. Subtle pneumatic airlock pressurization hiss (reuses pre-generated noise buffer & filter)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSharedNoiseBuffer(ctx);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.02, now + 0.12);
    nGain.gain.linearRampToValueAtTime(0.013, now + 0.45);
    nGain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    noise.connect(nGain);
    if (this.pressurizeBpFilter) {
      this.pressurizeBpFilter.frequency.cancelScheduledValues(now);
      this.pressurizeBpFilter.frequency.setValueAtTime(680, now);
      this.pressurizeBpFilter.frequency.exponentialRampToValueAtTime(2150, now + 0.32);
      this.pressurizeBpFilter.frequency.exponentialRampToValueAtTime(920, now + dur);
      nGain.connect(this.pressurizeBpFilter);
    } else {
      nGain.connect(this.getBus('sfx'));
    }
    noise.start(now, 0, dur + 0.02);

    // 2. Smooth ascending nanite-seal cabin pressure tone
    const sealOsc = ctx.createOscillator();
    const sealGain = ctx.createGain();
    sealOsc.type = 'triangle';
    sealOsc.frequency.setValueAtTime(246.94, now);
    sealOsc.frequency.exponentialRampToValueAtTime(493.88, now + 0.34);
    sealOsc.frequency.exponentialRampToValueAtTime(isFullHeal ? 739.99 : 659.25, now + 0.72);

    sealGain.gain.setValueAtTime(0.001, now);
    sealGain.gain.linearRampToValueAtTime(0.044, now + 0.08);
    sealGain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);

    sealOsc.connect(sealGain);
    if (this.pressurizeLpFilter) {
      sealGain.connect(this.pressurizeLpFilter);
    } else {
      sealGain.connect(this.getBus('sfx'));
    }
    sealOsc.start(now);
    sealOsc.stop(now + 0.78);

    // 3. Delicate crystalline seal confirmation chimes staggered across progressive repair
    const chimes = isFullHeal ? CHIMES_FULL_HEAL : CHIMES_PARTIAL_HEAL;
    for (let idx = 0; idx < chimes.length; idx++) {
      const freq = chimes[idx];
      const t = now + 0.16 + idx * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
      osc.connect(g);
      g.connect(this.getBus('sfx'));
      osc.start(t);
      osc.stop(t + 0.34);
    }
  }

  public playDecompression(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 1.12;

    // Pressurized decompression hiss (reuses pre-generated noise buffer & filter)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSharedNoiseBuffer(ctx);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.077, now + 0.08);
    nGain.gain.linearRampToValueAtTime(0.098, now + dur * 0.85);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(nGain);
    if (this.decompressionBpFilter) {
      this.decompressionBpFilter.frequency.cancelScheduledValues(now);
      this.decompressionBpFilter.frequency.setValueAtTime(1400, now);
      this.decompressionBpFilter.frequency.exponentialRampToValueAtTime(3200, now + dur);
      nGain.connect(this.decompressionBpFilter);
    } else {
      nGain.connect(this.getBus('sfx'));
    }
    noise.start(now, 0, dur + 0.02);

    // Rising reactor overload whine
    const whine = ctx.createOscillator();
    const wGain = ctx.createGain();
    whine.type = 'sawtooth';
    whine.frequency.setValueAtTime(180, now);
    whine.frequency.exponentialRampToValueAtTime(840, now + dur);

    wGain.gain.setValueAtTime(0.02, now);
    wGain.gain.linearRampToValueAtTime(0.09, now + dur * 0.92);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    whine.connect(wGain);
    wGain.connect(this.getBus('sfx'));
    whine.start(now);
    whine.stop(now + dur + 0.02);
  }

  public playSubExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);

    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.getBus('sfx'));
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPlayerExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Deep resonant bass boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.65);

    subGain.gain.setValueAtTime(0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    sub.connect(subGain);
    subGain.connect(this.getBus('sfx'));
    sub.start(now);
    sub.stop(now + 0.7);

    // Filtered explosion blast noise (reuses pre-generated noise buffer & filter)
    const dur = 0.55;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSharedNoiseBuffer(ctx);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(nGain);
    if (this.explosionLpFilter) {
      this.explosionLpFilter.frequency.cancelScheduledValues(now);
      this.explosionLpFilter.frequency.setValueAtTime(1800, now);
      this.explosionLpFilter.frequency.exponentialRampToValueAtTime(160, now + dur);
      nGain.connect(this.explosionLpFilter);
    } else {
      nGain.connect(this.getBus('sfx'));
    }
    noise.start(now, 0, dur + 0.02);

    // Celestial brass shimmer ring
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(520, now);
    chime.frequency.exponentialRampToValueAtTime(140, now + 0.45);

    cGain.gain.setValueAtTime(0.08, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    chime.connect(cGain);
    cGain.connect(this.getBus('sfx'));
    chime.start(now);
    chime.stop(now + 0.5);
  }

  private playVoiceClip(key: 'hullCritical', volume: number): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const buffer = this.voiceBuffers[key];
    if (!buffer) return false;

    this.stopWarningVoice();

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);

    source.connect(gain);
    gain.connect(this.getBus('voice'));
    source.onended = () => {
      if (this.activeWarningSource === source) {
        this.activeWarningSource = null;
      }
    };

    this.activeWarningSource = source;
    source.start(ctx.currentTime);
    return true;
  }

  public playWarningVoice(_critical = true, isRepeat = false): void {
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Subtle critical hull alert pulse before the voice line
    for (let idx = 0; idx < CRITICAL_WARN_NOTES.length; idx++) {
      const freq = CRITICAL_WARN_NOTES[idx];
      const start = now + idx * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc.connect(gain);
      if (this.warningLpFilter) {
        gain.connect(this.warningLpFilter);
      } else {
        gain.connect(this.getBus('voice'));
      }
      osc.start(start);
      osc.stop(start + 0.15);
    }

    // 2. Play the critical hull warning voice clip and duck music smoothly
    this.duckMusic(
      isRepeat ? MUSIC_REPEAT_DUCK_GAIN : MUSIC_DUCK_GAIN,
      MUSIC_DUCK_DURATION_SEC
    );
    const played = this.playVoiceClip('hullCritical', 0.96);
    if (!played) {
      // If still decoding on very first trigger, retry briefly
      window.setTimeout(() => {
        if (!this.muted) {
          this.playVoiceClip('hullCritical', 0.96);
        }
      }, 320);
    }
  }

  public stopWarningVoice(): void {
    if (this.activeWarningSource) {
      try {
        this.activeWarningSource.stop();
      } catch {
        // Ignore already stopped source
      }
      this.activeWarningSource = null;
    }
  }

  public playUiHover(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 48) return;
    this.lastHoverTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Delicate brass gear tick
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.024);

    gain.gain.setValueAtTime(0.024, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);

    osc.connect(gain);
    gain.connect(this.getBus('ui'));
    osc.start(now);
    osc.stop(now + 0.032);
  }

  private playUiClickFallback(
    ctx: AudioContext,
    variant: 'primary' | 'secondary' | 'tab'
  ): void {
    if (this.muted || this.settings.master <= 0.001) return;
    const now = ctx.currentTime;

    // 1. Short metallic square click transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();

    const clickFreq = variant === 'primary' ? 1180 : variant === 'tab' ? 1560 : 1340;
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(clickFreq, now);
    clickOsc.frequency.exponentialRampToValueAtTime(clickFreq * 0.42, now + 0.032);

    clickGain.gain.setValueAtTime(0.065, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    clickOsc.connect(clickGain);
    if (this.uiClickBpFilter) {
      clickGain.connect(this.uiClickBpFilter);
    } else {
      clickGain.connect(this.getBus('ui'));
    }
    clickOsc.start(now);
    clickOsc.stop(now + 0.04);

    // 2. Soft sine tail
    const baseHz = variant === 'primary' ? 440 : variant === 'tab' ? 587.33 : 493.88;
    const tailDur = variant === 'primary' ? 0.19 : 0.12;
    const count = variant === 'primary' ? 2 : 1;

    for (let idx = 0; idx < count; idx++) {
      const freq = idx === 0 ? baseHz : baseHz * 1.498;
      const hum = ctx.createOscillator();
      const hGain = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(freq, now + idx * 0.02);
      hum.frequency.exponentialRampToValueAtTime(freq * 0.985, now + tailDur);

      hGain.gain.setValueAtTime(variant === 'primary' ? 0.045 : 0.032, now + idx * 0.02);
      hGain.gain.exponentialRampToValueAtTime(0.0008, now + tailDur);

      hum.connect(hGain);
      hGain.connect(this.getBus('ui'));
      hum.start(now + idx * 0.02);
      hum.stop(now + tailDur + 0.015);
    }
  }

  public playUiClick(variant: 'primary' | 'secondary' | 'tab' = 'secondary'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastUiClickTime < 30) return;
    this.lastUiClickTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const triggerBuffer = (buffer: AudioBuffer) => {
      if (this.muted || this.settings.master <= 0.001) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const rate = variant === 'primary' ? 0.95 : variant === 'tab' ? 1.12 : 1.0;
      source.playbackRate.setValueAtTime(rate, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(variant === 'primary' ? 0.9 : 0.78, ctx.currentTime);

      source.connect(gain);
      gain.connect(this.getBus('ui'));
      source.start(ctx.currentTime);
    };

    if (this.uiClickBuffer) {
      triggerBuffer(this.uiClickBuffer);
      return;
    }

    if (this.uiClickFailed || !this.uiClickDecodePromise) {
      this.playUiClickFallback(ctx, variant);
      return;
    }

    this.uiClickDecodePromise.then((decoded) => {
      if (decoded) {
        triggerBuffer(decoded);
      } else {
        this.playUiClickFallback(ctx, variant);
      }
    });
  }

  public playHangarEquip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Crisp metallic docking latch transient
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(620, now);
    latch.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    latchGain.gain.setValueAtTime(0.001, now);
    latchGain.gain.linearRampToValueAtTime(0.08, now + 0.008);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    latch.connect(latchGain);
    if (this.uiClickBpFilter) {
      latchGain.connect(this.uiClickBpFilter);
    } else {
      latchGain.connect(this.getBus('ui'));
    }
    latch.start(now);
    latch.stop(now + 0.06);

    // 2. Ascending brass/crystal confirmation fifth
    const notes = [523.25, 783.99];
    for (let i = 0; i < notes.length; i++) {
      const start = now + 0.03 + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.06 : 0.05, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.28);
      osc.connect(gain);
      gain.connect(this.getBus('ui'));
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  public playPauseTransition(opening: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Astrolabic brass ring lock / unlock sweep
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 520 : 310, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 290 : 540, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    if (this.pauseLpFilter) {
      gain.connect(this.pauseLpFilter);
    } else {
      gain.connect(this.getBus('ui'));
    }
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public startPauseHum(): void {
    this.setMusicPaused(true);
    if (this.muted || this.pauseHum) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    // Warm celestial astrolabe mechanical hum (perfect fifth drone with gentle shimmer)
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(110, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(165.4, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.75, now);
    lfoGain.gain.setValueAtTime(0.006, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    masterGain.gain.setValueAtTime(0.0005, now);
    masterGain.gain.linearRampToValueAtTime(0.022, now + 0.28);

    lfo.connect(lfoGain);
    lfoGain.connect(masterGain.gain);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(this.getBus('ui'));

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    this.pauseHum = { osc1, osc2, lfo, masterGain };
  }

  private stopPauseHumOscillators(): void {
    if (!this.pauseHum) return;
    const { osc1, osc2, lfo, masterGain } = this.pauseHum;
    this.pauseHum = null;

    if (this.ctx) {
      const now = this.ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0005, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc1.stop(now + 0.18);
        osc2.stop(now + 0.18);
        lfo.stop(now + 0.18);
      } catch {
        // Ignore already stopped oscillators
      }
    }
  }

  public stopPauseHum(): void {
    this.setMusicPaused(false);
    this.stopPauseHumOscillators();
  }

  public playGameOver(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < GAME_OVER_NOTES.length; i++) {
      const freq = GAME_OVER_NOTES[i];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      osc.connect(gain);
      gain.connect(this.getBus('sfx'));
      osc.start(t);
      osc.stop(t + 0.38);
    }
  }

  public stopCutsceneAudio(): void {
    if (this.cutsceneMasterGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.cutsceneMasterGain.gain.cancelScheduledValues(now);
        this.cutsceneMasterGain.gain.setValueAtTime(
          Math.max(0.0005, this.cutsceneMasterGain.gain.value),
          now
        );
        this.cutsceneMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      } catch {
        // Ignore gain automation error
      }
    }
    const stopAt = this.ctx ? this.ctx.currentTime + 0.1 : 0;
    for (const node of this.cutsceneStopNodes) {
      try {
        node.stop(stopAt);
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    this.cutsceneStopNodes = [];
    this.cutsceneMasterGain = null;
  }

  public playCutsceneWarpSequence(): void {
    this.stopCutsceneAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(1, now);
    bus.connect(this.getBus('sfx'));
    this.cutsceneMasterGain = bus;

    // 1. Orbit turbine spool-up (0.0s -> 1.75s) + hyper-warp surge (1.75s -> 3.35s)
    const drone = ctx.createOscillator();
    const drone2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const droneGain = ctx.createGain();

    drone.type = 'sawtooth';
    drone.frequency.setValueAtTime(58, now);
    drone.frequency.exponentialRampToValueAtTime(124, now + 1.72);
    drone.frequency.exponentialRampToValueAtTime(420, now + 1.98);
    drone.frequency.exponentialRampToValueAtTime(92, now + 3.32);

    drone2.type = 'triangle';
    drone2.frequency.setValueAtTime(116, now);
    drone2.frequency.exponentialRampToValueAtTime(248, now + 1.72);
    drone2.frequency.exponentialRampToValueAtTime(620, now + 2.02);
    drone2.frequency.exponentialRampToValueAtTime(140, now + 3.32);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 1.7);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 1.92);
    filter.frequency.exponentialRampToValueAtTime(340, now + 3.3);
    filter.Q.setValueAtTime(2.4, now);

    droneGain.gain.setValueAtTime(0.001, now);
    droneGain.gain.linearRampToValueAtTime(0.08, now + 0.35);
    droneGain.gain.linearRampToValueAtTime(0.13, now + 1.72);
    droneGain.gain.linearRampToValueAtTime(0.19, now + 1.84);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + 3.35);

    drone.connect(filter);
    drone2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(bus);

    drone.start(now);
    drone2.start(now);
    drone.stop(now + 3.4);
    drone2.stop(now + 3.4);

    // 2. Hyper-warp launch bass boom + filtered noise rush at t = +1.75s
    const launchAt = now + 1.75;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, launchAt);
    sub.frequency.exponentialRampToValueAtTime(34, launchAt + 0.72);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.setValueAtTime(0.24, launchAt);
    subGain.gain.exponentialRampToValueAtTime(0.001, launchAt + 0.78);
    sub.connect(subGain);
    subGain.connect(bus);
    sub.start(launchAt);
    sub.stop(launchAt + 0.8);

    const dur = 1.45;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getSharedNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1800, launchAt);
    nFilter.frequency.exponentialRampToValueAtTime(280, launchAt + dur);
    nFilter.Q.setValueAtTime(1.1, launchAt);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, launchAt);
    nGain.gain.linearRampToValueAtTime(0.091, launchAt + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, launchAt + dur);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(bus);
    noise.start(launchAt, 0, dur + 0.02);

    this.cutsceneStopNodes = [drone, drone2, sub, noise];
  }

  public playCutsceneRiftExit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    subGain.gain.setValueAtTime(0.22, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    sub.connect(subGain);
    subGain.connect(this.getBus('sfx'));
    sub.start(now);
    sub.stop(now + 0.6);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(523.25, now);
    chime.frequency.exponentialRampToValueAtTime(261.63, now + 0.45);
    chimeGain.gain.setValueAtTime(0.08, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    chime.connect(chimeGain);
    chimeGain.connect(this.getBus('sfx'));
    chime.start(now);
    chime.stop(now + 0.5);
  }

  /** Salto de bioma: carga ascendente (1,0 s), clarão com impacto grave e chegada suave. */
  public playBiomeJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const peak = now + 1.0;
    const sfx = this.getBus('sfx');

    // Varredura de carga: serrilhada filtrada subindo
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(620, peak);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(5200, peak);
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.exponentialRampToValueAtTime(0.085, peak - 0.06);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, peak + 0.55);
    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(sfx);
    osc.start(now);
    osc.stop(peak + 0.6);

    // Impacto grave no clarão
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130, peak);
    sub.frequency.exponentialRampToValueAtTime(34, peak + 0.7);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.setValueAtTime(0.24, peak);
    subGain.gain.exponentialRampToValueAtTime(0.001, peak + 0.75);
    sub.connect(subGain);
    subGain.connect(sfx);
    sub.start(peak);
    sub.stop(peak + 0.8);

    // Chegada: tom suave descendo
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(659.25, peak + 0.15);
    chime.frequency.exponentialRampToValueAtTime(329.63, peak + 1.1);
    chimeGain.gain.setValueAtTime(0.0001, now);
    chimeGain.gain.setValueAtTime(0.07, peak + 0.15);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, peak + 1.15);
    chime.connect(chimeGain);
    chimeGain.connect(sfx);
    chime.start(peak + 0.15);
    chime.stop(peak + 1.2);
  }

  public playSlowMoExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.85);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    sub.connect(subGain);
    subGain.connect(this.getBus('sfx'));
    sub.start(now);
    sub.stop(now + 0.9);

    const lowTone = ctx.createOscillator();
    const lowGain = ctx.createGain();
    lowTone.type = 'triangle';
    lowTone.frequency.setValueAtTime(240, now);
    lowTone.frequency.exponentialRampToValueAtTime(64, now + 0.65);
    lowGain.gain.setValueAtTime(0.09, now);
    lowGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    lowTone.connect(lowGain);
    lowGain.connect(this.getBus('sfx'));
    lowTone.start(now);
    lowTone.stop(now + 0.7);
  }
}
