const MUTE_KEY = 'solaris_muted_v1';
const AUDIO_SETTINGS_KEY = 'solaris_audio_settings_v1';

export interface AudioSettings {
  master: number;
  sfx: number;
  voice: number;
  ui: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 1,
  sfx: 0.9,
  voice: 0.5,
  ui: 0.85,
};

const PENTATONIC_HZ = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.73];
const OVERDRIVE_NOTES = [440, 554.37, 659.25, 880];
const WAVE_CLEAR_NOTES = [523.25, 659.25, 783.99];
const CHIMES_FULL_HEAL = [783.99, 1046.5];
const CHIMES_PARTIAL_HEAL = [659.25, 987.77];
const CRITICAL_WARN_NOTES = [138.59, 103.83];
const LOW_WARN_NOTES = [138.59];
const GAME_OVER_NOTES = [392.0, 349.23, 293.66, 220.0];

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.max(0, Math.min(1, val));
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private uiBus: GainNode | null = null;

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

  private voiceBuffers: Partial<Record<'hullLow' | 'hullCritical', AudioBuffer>> = {};
  private voiceRawPromises: Partial<Record<'hullLow' | 'hullCritical', Promise<ArrayBuffer | null>>> = {};
  private voiceLoading = false;
  private uiClickRawPromise: Promise<ArrayBuffer | null> | null = null;
  private uiClickBuffer: AudioBuffer | null = null;
  private uiClickDecodePromise: Promise<AudioBuffer | null> | null = null;
  private uiClickFailed = false;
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
      this.voiceRawPromises.hullLow = fetch('/assets/audio/hull_low.mp3')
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
        this.settings = {
          master: clamp01(parsed.master ?? DEFAULT_AUDIO_SETTINGS.master),
          sfx: clamp01(parsed.sfx ?? DEFAULT_AUDIO_SETTINGS.sfx),
          voice: clamp01(parsed.voice ?? DEFAULT_AUDIO_SETTINGS.voice),
          ui: clamp01(parsed.ui ?? DEFAULT_AUDIO_SETTINGS.ui),
        };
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
    this.settings = {
      master: clamp01(partial.master ?? this.settings.master),
      sfx: clamp01(partial.sfx ?? this.settings.sfx),
      voice: clamp01(partial.voice ?? this.settings.voice),
      ui: clamp01(partial.ui ?? this.settings.ui),
    };
    this.applyBusGains();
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
      this.stopPauseHum();
      this.stopCutsceneAudio();
      this.silenceSfxPools();
    }
    this.applyBusGains();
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
      this.stopPauseHum();
      this.stopCutsceneAudio();
      this.silenceSfxPools();
      this.applyBusGains();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      this.applyBusGains();
      if (!this.muted && this.settings.master > 0.001 && this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.masterBus || !this.sfxBus || !this.voiceBus || !this.uiBus) return;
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

      this.sfxBus.connect(this.masterBus);
      this.voiceBus.connect(this.masterBus);
      this.uiBus.connect(this.masterBus);
      this.masterBus.connect(this.ctx.destination);

      this.masterBus.gain.setValueAtTime(this.muted ? 0 : this.settings.master, this.ctx.currentTime);
      this.sfxBus.gain.setValueAtTime(this.settings.sfx, this.ctx.currentTime);
      this.voiceBus.gain.setValueAtTime(this.settings.voice, this.ctx.currentTime);
      this.uiBus.gain.setValueAtTime(this.settings.ui, this.ctx.currentTime);
      this.ensureReusableFilters(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.voiceLoading) {
      this.preloadHullVoices(this.ctx);
    }
    if (!this.uiClickDecodePromise) {
      this.preloadUiClick(this.ctx);
    }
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
      totalDur = 0.125;
    } else if (key === 'destroy_medium') {
      totalDur = 0.185;
    } else if (key === 'destroy_large') {
      totalDur = 0.285;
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
      const dur = key === 'destroy_large' ? 0.28 : key === 'destroy_medium' ? 0.18 : 0.12;
      const startFreq = key === 'destroy_large' ? 170 : key === 'destroy_medium' ? 230 : 310;
      const subGain = key === 'destroy_large' ? 0.16 : 0.11;
      this.renderSweepIntoSamples(data, sr, 'sine', startFreq, 42, subGain, 0, dur, dur);
      this.renderSweepIntoSamples(
        data,
        sr,
        'triangle',
        startFreq * 2.4,
        startFreq * 0.9,
        0.055,
        0,
        dur * 0.85,
        dur * 0.8
      );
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

  private playSfxBuffer(ctx: AudioContext, buffer: AudioBuffer, playbackRate = 1): void {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (playbackRate !== 1) {
      src.playbackRate.value = playbackRate;
    }
    src.connect(this.getBus('sfx'));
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
    const urls: Record<'hullLow' | 'hullCritical', string> = {
      hullLow: '/assets/audio/hull_low.mp3',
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

  public unlock(): void {
    this.ensureContext();
  }

  public async suspend(): Promise<void> {
    this.stopWarningVoice();
    this.stopPauseHum();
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
  }

  public playShoot(overdrive: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perfNow = performance.now();
    if (perfNow - this.lastShootTriggerMs < 42) {
      return;
    }
    this.lastShootTriggerMs = perfNow;

    const buffer = this.getOrBuildSfxBuffer(ctx, overdrive ? 'shoot_od' : 'shoot_normal');
    const rate = 0.96 + Math.random() * 0.08;
    this.playSfxBuffer(ctx, buffer, rate);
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
    this.playSfxBuffer(ctx, buffer);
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

  private playVoiceClip(key: 'hullLow' | 'hullCritical', volume: number): boolean {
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

  public playWarningVoice(critical = false): void {
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Subtle low hull alert pulse before the voice line
    const notes = critical ? CRITICAL_WARN_NOTES : LOW_WARN_NOTES;
    for (let idx = 0; idx < notes.length; idx++) {
      const freq = notes[idx];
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

    // 2. Play the hull warning voice clip
    const clipKey = critical ? 'hullCritical' : 'hullLow';
    const played = this.playVoiceClip(clipKey, 0.96);
    if (!played) {
      // If still decoding on very first trigger, retry briefly
      window.setTimeout(() => {
        if (!this.muted) {
          this.playVoiceClip(clipKey, 0.96);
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

  public stopPauseHum(): void {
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
