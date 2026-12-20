import type { Lang } from '../i18n';
import type { BossKind, EffectiveQuality, FpsLimit, ShipId } from './types';

export const BENCHMARK_SEED = 12345;
export const BENCHMARK_WARMUP_SEC = 5;
export const BENCHMARK_COMMON_END_SEC = 30;
export const BENCHMARK_MINIBOSS_END_SEC = 50;
export const BENCHMARK_TOTAL_SEC = 75;
export const BENCHMARK_MEASURED_SEC = BENCHMARK_TOTAL_SEC - BENCHMARK_WARMUP_SEC;

export const BENCHMARK_SHIP_SEQUENCE: readonly ShipId[] = [
  'SOLARIS',
  'VESPA',
  'BASTILHA',
  'PRISMA',
] as const;

export const BENCHMARK_MINIBOSS_SEQUENCE: ReadonlyArray<{
  readonly wave: number;
  readonly kind: BossKind;
  readonly shipId: ShipId;
}> = [
  { wave: 5, kind: 'SENTINEL', shipId: 'SOLARIS' },
  { wave: 15, kind: 'REAPER', shipId: 'VESPA' },
  { wave: 25, kind: 'PRISM_MOTHER', shipId: 'PRISMA' },
] as const;

export const BENCHMARK_MAINBOSS_SEQUENCE: ReadonlyArray<{
  readonly wave: number;
  readonly kind: BossKind;
  readonly shipId: ShipId;
}> = [
  { wave: 10, kind: 'DREADNOUGHT', shipId: 'BASTILHA' },
  { wave: 20, kind: 'HYDRA', shipId: 'VESPA' },
  { wave: 30, kind: 'ECLIPSE', shipId: 'PRISMA' },
] as const;

export const BENCHMARK_BOSS_LIST: readonly BossKind[] = [
  'SENTINEL',
  'REAPER',
  'PRISM_MOTHER',
  'DREADNOUGHT',
  'HYDRA',
  'ECLIPSE',
] as const;

export const BENCHMARK_BOSS_TO_CODE: Record<BossKind, number> = {
  SENTINEL: 1,
  REAPER: 2,
  PRISM_MOTHER: 3,
  DREADNOUGHT: 4,
  HYDRA: 5,
  ECLIPSE: 6,
};

export const BENCHMARK_BOSS_DISPLAY_NAMES: Record<BossKind, { pt: string; en: string }> = {
  SENTINEL: { pt: 'Sentinela', en: 'Sentinel' },
  REAPER: { pt: 'Ceifador', en: 'Reaper' },
  PRISM_MOTHER: { pt: 'Mãe Prisma', en: 'Prism Mother' },
  DREADNOUGHT: { pt: 'Couraçado', en: 'Dreadnought' },
  HYDRA: { pt: 'Hidra', en: 'Hydra' },
  ECLIPSE: { pt: 'Eclipse', en: 'Eclipse' },
};

export const BENCHMARK_SHIP_DISPLAY_NAMES: Record<ShipId, string> = {
  SOLARIS: 'Solaris',
  VESPA: 'Vespa',
  BASTILHA: 'Bastilha',
  PRISMA: 'Prisma',
};
export const BENCHMARK_HISTORY_KEY = 'solaris_benchmark_history_v1';
export const BENCHMARK_ISOLATION_SCENE_SEC = 10;
export const BENCHMARK_ISOLATION_SCENES = [
  'bg',
  'bg_player',
  'bg_player_20',
  'bg_player_56',
] as const;
export type IsolationSceneId = (typeof BENCHMARK_ISOLATION_SCENES)[number];
export const ISOLATION_HISTORY_KEY = 'solaris_isolation_history_v1';
export const BENCHMARK_DIAGNOSTIC_SCENE_SEC = 8;
export const BENCHMARK_DIAGNOSTIC_SCENES = [
  'diag_empty_raf',
  'diag_clear_no_hud',
  'diag_bg_no_hud',
  'diag_bg_hud',
  'diag_bg_no_desync',
  'diag_c_no_damage_fx',
  'diag_c_muted',
] as const;
export type DiagnosticSceneId = (typeof BENCHMARK_DIAGNOSTIC_SCENES)[number];
export const DIAGNOSTIC_HISTORY_KEY = 'solaris_diagnostic_history_v1';
export const BENCHMARK_MAX_HISTORY = 10;
export const BENCHMARK_CAPACITY = 32768;

export type BenchmarkQualityChoice = 'current' | 'high' | 'medium' | 'low' | 'all';
export type BenchmarkPhaseId = 'common' | 'miniboss' | 'boss';
export type BenchmarkPhaseCode = 0 | 1 | 2;
export type BenchmarkGrade = 'A' | 'B' | 'C' | 'D';

export interface IsolationSceneResult {
  scene: IsolationSceneId;
  sampleCount: number;
  avgFps: number;
  low1Fps: number;
  p95Ms: number;
  worstFrameMs: number;
  worstFrameCause: string;
  avgUpdateMs: number;
  avgRenderMs: number;
}

export interface IsolationProgress {
  sceneIndex: number;
  sceneCount: number;
  scene: IsolationSceneId;
  quality: EffectiveQuality;
  elapsedSec: number;
  totalSec: number;
}

export interface IsolationBenchmarkReport {
  id: string;
  timestampIso: string;
  appVersion: string;
  quality: EffectiveQuality;
  fpsLimit: FpsLimit;
  canvasWidth: number;
  canvasHeight: number;
  meta: BenchmarkDeviceMetadata;
  scenes: IsolationSceneResult[];
}

export interface DiagnosticEnvironmentInfo {
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  visibilityState: string;
  saveData: boolean | null;
  reducedMotion: boolean;
  lowBatteryThrottleSuspected: boolean;
}

export interface DiagnosticSceneResult {
  scene: DiagnosticSceneId;
  sampleCount: number;
  avgFps: number;
  low1Fps: number;
  p95Ms: number;
  worstFrameMs: number;
  worstFrameCause: string;
  avgUpdateMs: number;
  avgRenderMs: number;
}

export interface DiagnosticProgress {
  sceneIndex: number;
  sceneCount: number;
  scene: DiagnosticSceneId;
  quality: EffectiveQuality;
  elapsedSec: number;
  totalSec: number;
  hideHud: boolean;
  disableDamageFx: boolean;
}

export interface DiagnosticBenchmarkReport {
  id: string;
  timestampIso: string;
  appVersion: string;
  quality: EffectiveQuality;
  fpsLimit: FpsLimit;
  canvasWidth: number;
  canvasHeight: number;
  meta: BenchmarkDeviceMetadata;
  env: DiagnosticEnvironmentInfo;
  scenes: DiagnosticSceneResult[];
}

export const BENCHMARK_CAUSE_LABELS = [
  'frame',
  'update',
  'render',
  'GC/rafGap',
  'resize',
  'qualityChange',
  'waveChange',
  'emitHud',
  'spawnEnemy',
  'spawnBoss',
  'ensureBgCache',
  'rebuildNebulaCache',
  'getGlowSprite',
  'bossHullCache',
  'sceneryCache',
  'imageLoad',
  'audioFetch',
  'decodeAudioData',
  'sparkPickup',
  'damagePlayer',
  'repair',
  'browserPause',
] as const;

export const BENCHMARK_CAUSE_TO_ID: Record<string, number> = Object.fromEntries(
  BENCHMARK_CAUSE_LABELS.map((label, idx) => [label, idx])
);

export function formatBenchmarkCause(cause: string, lang: Lang): string {
  if (cause === 'browserPause') {
    return lang === 'pt' ? 'pausa do navegador (sem JS)' : 'browser pause (no JS)';
  }
  return cause;
}

export interface BenchmarkProgress {
  passIndex: number;
  passCount: number;
  quality: EffectiveQuality;
  elapsedSec: number;
  totalSec: number;
  inWarmup: boolean;
  phase: 'warmup' | BenchmarkPhaseId;
  shipId?: ShipId;
  bossKind?: BossKind | null;
}

export interface BenchmarkPhaseStats {
  phase: BenchmarkPhaseId;
  sampleCount: number;
  avgFps: number;
  worstFrameMs: number;
}

export interface BenchmarkDeviceMetadata {
  userAgentSummary: string;
  userAgentRaw: string;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  canvasWidth: number;
  canvasHeight: number;
  quality: EffectiveQuality;
  fpsLimit: FpsLimit;
  appVersion: string;
  timestampIso: string;
}

export interface BenchmarkPassResult {
  quality: EffectiveQuality;
  durationMeasuredSec: number;
  sampleCount: number;
  avgFps: number;
  minFps: number;
  low1Fps: number;
  low01Fps: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  worstFrameMs: number;
  worstFrameCause: string;
  framesOver33ms: number;
  framesOver50ms: number;
  framesOver100ms: number;
  avgUpdateMs: number;
  p95UpdateMs: number;
  avgRenderMs: number;
  p95RenderMs: number;
  phases: {
    common: BenchmarkPhaseStats;
    miniboss: BenchmarkPhaseStats;
    boss: BenchmarkPhaseStats;
  };
  bossBreakdown?: Partial<Record<BossKind, BenchmarkPhaseStats>>;
  shipsTested?: ShipId[];
  peakEntities: {
    bullets: number;
    enemies: number;
    particles: number;
    sparks: number;
  };
  heapStartMb: number | null;
  heapEndMb: number | null;
  score: number;
  grade: BenchmarkGrade;
  meta: BenchmarkDeviceMetadata;
}

export interface BenchmarkRunReport {
  id: string;
  timestampIso: string;
  appVersion: string;
  selection: BenchmarkQualityChoice;
  results: BenchmarkPassResult[];
}

export interface BenchmarkPassDelta {
  avgFpsDelta: number;
  low1FpsDelta: number;
  worstFrameMsDelta: number;
  scoreDelta: number;
}

export function getAppVersion(): string {
  return typeof __APP_VERSION__ === 'string' && __APP_VERSION__.length > 0
    ? __APP_VERSION__
    : '0.0.0';
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getBenchmarkQualities(
  selection: BenchmarkQualityChoice,
  currentEffectiveQuality: EffectiveQuality
): EffectiveQuality[] {
  if (selection === 'all') return ['high', 'medium', 'low'];
  if (selection === 'current') return [currentEffectiveQuality];
  return [selection];
}

export function readJsHeapUsedBytes(): number | null {
  if (typeof performance === 'undefined') return null;
  const perfMem = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory;
  if (!perfMem || typeof perfMem.usedJSHeapSize !== 'number') return null;
  return Number.isFinite(perfMem.usedJSHeapSize) ? perfMem.usedJSHeapSize : null;
}

export function summarizeUserAgent(ua: string): string {
  if (!ua) return 'Unknown device';

  let os = 'Unknown OS';
  if (/Android/i.test(ua)) {
    const modelMatch = ua.match(/Android [^;)]*;\s*([^;)]+?)\s*(?:Build\/|\))/i);
    const verMatch = ua.match(/Android\s+([\d.]+)/i);
    const model = modelMatch?.[1]?.trim();
    const ver = verMatch?.[1];
    os = model ? `Android${ver ? ` ${ver}` : ''} (${model})` : `Android${ver ? ` ${ver}` : ''}`;
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    const iosMatch = ua.match(/OS\s+([\d_]+)/i);
    const device = /iPad/i.test(ua) ? 'iPad' : 'iPhone';
    os = iosMatch ? `${device} iOS ${iosMatch[1].replace(/_/g, '.')}` : device;
  } else if (/Windows NT/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Browser';
  const edg = ua.match(/Edg(?:A|iOS)?\/([\d.]+)/i);
  const opr = ua.match(/(?:OPR|Opera)\/([\d.]+)/i);
  const fx = ua.match(/Firefox\/([\d.]+)/i);
  const chr = ua.match(/(?:Chrome|CriOS)\/([\d.]+)/i);
  const saf = ua.match(/Version\/([\d.]+).*Safari/i);
  if (edg) browser = `Edge ${edg[1].split('.')[0]}`;
  else if (opr) browser = `Opera ${opr[1].split('.')[0]}`;
  else if (fx) browser = `Firefox ${fx[1].split('.')[0]}`;
  else if (chr) browser = `Chrome ${chr[1].split('.')[0]}`;
  else if (saf) browser = `Safari ${saf[1].split('.')[0]}`;

  return `${os} · ${browser}`;
}

export function collectDeviceMetadata(
  quality: EffectiveQuality,
  fpsLimit: FpsLimit,
  canvasWidth: number,
  canvasHeight: number
): BenchmarkDeviceMetadata {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
  const ua = nav?.userAgent ?? '';
  const cores =
    typeof nav?.hardwareConcurrency === 'number' && Number.isFinite(nav.hardwareConcurrency)
      ? nav.hardwareConcurrency
      : null;
  const mem =
    typeof nav?.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
      ? nav.deviceMemory
      : null;
  const screenW = typeof window !== 'undefined' && window.screen ? window.screen.width : canvasWidth;
  const screenH = typeof window !== 'undefined' && window.screen ? window.screen.height : canvasHeight;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  return {
    userAgentSummary: summarizeUserAgent(ua),
    userAgentRaw: ua,
    hardwareConcurrency: cores,
    deviceMemoryGb: mem,
    screenWidth: screenW,
    screenHeight: screenH,
    devicePixelRatio: Math.round(dpr * 100) / 100,
    canvasWidth,
    canvasHeight,
    quality,
    fpsLimit,
    appVersion: getAppVersion(),
    timestampIso: new Date().toISOString(),
  };
}

export async function collectDiagnosticEnvironment(
  scene0AvgFps: number
): Promise<DiagnosticEnvironmentInfo> {
  const visibilityState =
    typeof document !== 'undefined' && typeof document.visibilityState === 'string'
      ? document.visibilityState
      : 'unknown';

  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          connection?: { saveData?: boolean };
          getBattery?: () => Promise<{ level?: number; charging?: boolean }>;
        })
      : undefined;

  const saveData =
    nav?.connection && typeof nav.connection.saveData === 'boolean'
      ? nav.connection.saveData
      : null;

  const reducedMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  let batteryLevel: number | null = null;
  let batteryCharging: boolean | null = null;
  if (typeof nav?.getBattery === 'function') {
    try {
      const battery = await Promise.race([
        nav.getBattery(),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 400)),
      ]);
      if (battery && typeof battery.level === 'number' && Number.isFinite(battery.level)) {
        batteryLevel = Math.max(0, Math.min(100, Math.round(battery.level * 100)));
      }
      if (battery && typeof battery.charging === 'boolean') {
        batteryCharging = battery.charging;
      }
    } catch {
      batteryLevel = null;
      batteryCharging = null;
    }
  }

  return {
    batteryLevel,
    batteryCharging,
    visibilityState,
    saveData,
    reducedMotion,
    lowBatteryThrottleSuspected: scene0AvgFps > 0 && scene0AvgFps <= 35,
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function percentileSorted(sorted: Float32Array, p: number): number {
  const len = sorted.length;
  if (len === 0) return 0;
  const idx = Math.min(len - 1, Math.max(0, Math.floor((len - 1) * p)));
  return sorted[idx];
}

export function computeBenchmarkGrade(avgFps: number, low1Fps: number): BenchmarkGrade {
  if (avgFps >= 55 && low1Fps >= 45) return 'A';
  if (avgFps >= 45 && low1Fps >= 30) return 'B';
  if (avgFps >= 30 && low1Fps >= 20) return 'C';
  return 'D';
}

/**
 * Composite 0–100 benchmark score:
 * - 45 pts: avgFps relative to 60 FPS target (capped at 60 FPS)
 * - 35 pts: 1% low FPS relative to 55 FPS target (capped at 55 FPS)
 * - 20 pts: frame-time stability (deducts for p95 > 18 ms and >50 ms / >100 ms stutters)
 */
export function computeBenchmarkScore(
  avgFps: number,
  low1Fps: number,
  p95Ms: number,
  framesOver50ms: number,
  framesOver100ms: number
): number {
  const avgPart = Math.min(1, Math.max(0, avgFps / 60)) * 45;
  const lowPart = Math.min(1, Math.max(0, low1Fps / 55)) * 35;
  const p95Penalty = Math.max(0, (p95Ms - 18) * 0.45);
  const stutterPenalty = framesOver50ms * 0.45 + framesOver100ms * 1.3;
  const stabilityPart = Math.max(0, 20 - p95Penalty - stutterPenalty);
  return Math.max(0, Math.min(100, Math.round(avgPart + lowPart + stabilityPart)));
}

/**
 * Zero-allocation per-frame recorder backed by fixed-capacity TypedArrays.
 * Only one small slice+sort happens once at the end of a pass.
 */
export class BenchmarkRecorder {
  public readonly frameDeltaMs = new Float32Array(BENCHMARK_CAPACITY);
  public readonly updateMs = new Float32Array(BENCHMARK_CAPACITY);
  public readonly renderMs = new Float32Array(BENCHMARK_CAPACITY);
  public readonly phaseCode = new Uint8Array(BENCHMARK_CAPACITY);
  public readonly bossCode = new Uint8Array(BENCHMARK_CAPACITY);
  public readonly causeId = new Uint8Array(BENCHMARK_CAPACITY);

  public count = 0;
  public totalMeasuredMs = 0;
  public maxBullets = 0;
  public maxEnemies = 0;
  public maxParticles = 0;
  public maxSparks = 0;
  public heapStartBytes: number | null = null;
  public heapEndBytes: number | null = null;

  public reset(): void {
    this.count = 0;
    this.totalMeasuredMs = 0;
    this.maxBullets = 0;
    this.maxEnemies = 0;
    this.maxParticles = 0;
    this.maxSparks = 0;
    this.heapStartBytes = null;
    this.heapEndBytes = null;
  }

  public recordFrame(
    deltaMs: number,
    updMs: number,
    renMs: number,
    phase: BenchmarkPhaseCode,
    causeLabel: string,
    bulletsCount: number,
    enemiesCount: number,
    particlesCount: number,
    sparksCount: number,
    bossCode = 0
  ): void {
    const idx = this.count;
    if (idx < BENCHMARK_CAPACITY) {
      this.frameDeltaMs[idx] = deltaMs;
      this.updateMs[idx] = updMs;
      this.renderMs[idx] = renMs;
      this.phaseCode[idx] = phase;
      this.bossCode[idx] = bossCode;
      this.causeId[idx] = BENCHMARK_CAUSE_TO_ID[causeLabel] ?? 0;
      this.count = idx + 1;
    }
    this.totalMeasuredMs += deltaMs;
    if (bulletsCount > this.maxBullets) this.maxBullets = bulletsCount;
    if (enemiesCount > this.maxEnemies) this.maxEnemies = enemiesCount;
    if (particlesCount > this.maxParticles) this.maxParticles = particlesCount;
    if (sparksCount > this.maxSparks) this.maxSparks = sparksCount;
  }

  public finalize(meta: BenchmarkDeviceMetadata): BenchmarkPassResult {
    const n = this.count;
    if (n === 0) {
      return {
        quality: meta.quality,
        durationMeasuredSec: 0,
        sampleCount: 0,
        avgFps: 0,
        minFps: 0,
        low1Fps: 0,
        low01Fps: 0,
        p50Ms: 0,
        p95Ms: 0,
        p99Ms: 0,
        worstFrameMs: 0,
        worstFrameCause: 'frame',
        framesOver33ms: 0,
        framesOver50ms: 0,
        framesOver100ms: 0,
        avgUpdateMs: 0,
        p95UpdateMs: 0,
        avgRenderMs: 0,
        p95RenderMs: 0,
        phases: {
          common: { phase: 'common', sampleCount: 0, avgFps: 0, worstFrameMs: 0 },
          miniboss: { phase: 'miniboss', sampleCount: 0, avgFps: 0, worstFrameMs: 0 },
          boss: { phase: 'boss', sampleCount: 0, avgFps: 0, worstFrameMs: 0 },
        },
        peakEntities: {
          bullets: this.maxBullets,
          enemies: this.maxEnemies,
          particles: this.maxParticles,
          sparks: this.maxSparks,
        },
        heapStartMb: this.heapStartBytes !== null ? round1(this.heapStartBytes / (1024 * 1024)) : null,
        heapEndMb: this.heapEndBytes !== null ? round1(this.heapEndBytes / (1024 * 1024)) : null,
        score: 0,
        grade: 'D',
        meta,
      };
    }

    let over33 = 0;
    let over50 = 0;
    let over100 = 0;
    let updSum = 0;
    let renSum = 0;
    let worstIdx = 0;
    let worstVal = -1;

    const phaseCounts = [0, 0, 0];
    const phaseSums = [0, 0, 0];
    const phaseWorst = [0, 0, 0];
    const bossCounts = [0, 0, 0, 0, 0, 0, 0];
    const bossSums = [0, 0, 0, 0, 0, 0, 0];
    const bossWorst = [0, 0, 0, 0, 0, 0, 0];

    for (let i = 0; i < n; i++) {
      const f = this.frameDeltaMs[i];
      const u = this.updateMs[i];
      const r = this.renderMs[i];
      const p = this.phaseCode[i];
      const bc = this.bossCode[i];
      if (f > 33) over33++;
      if (f > 50) over50++;
      if (f > 100) over100++;
      updSum += u;
      renSum += r;
      if (f > worstVal) {
        worstVal = f;
        worstIdx = i;
      }
      if (p <= 2) {
        phaseCounts[p]++;
        phaseSums[p] += f;
        if (f > phaseWorst[p]) phaseWorst[p] = f;
      }
      if (bc >= 1 && bc <= 6) {
        bossCounts[bc]++;
        bossSums[bc] += f;
        if (f > bossWorst[bc]) bossWorst[bc] = f;
      }
    }

    const sortedFrames = this.frameDeltaMs.slice(0, n).sort();
    const sortedUpdate = this.updateMs.slice(0, n).sort();
    const sortedRender = this.renderMs.slice(0, n).sort();

    const p50Ms = percentileSorted(sortedFrames, 0.5);
    const p95Ms = percentileSorted(sortedFrames, 0.95);
    const p99Ms = percentileSorted(sortedFrames, 0.99);
    const worstFrameMs = sortedFrames[n - 1];

    const worst1Count = Math.max(1, Math.ceil(n * 0.01));
    let worst1Sum = 0;
    for (let i = n - worst1Count; i < n; i++) {
      worst1Sum += sortedFrames[i];
    }
    const meanWorst1Ms = worst1Sum / worst1Count;

    const worst01Count = Math.max(1, Math.ceil(n * 0.001));
    let worst01Sum = 0;
    for (let i = n - worst01Count; i < n; i++) {
      worst01Sum += sortedFrames[i];
    }
    const meanWorst01Ms = worst01Sum / worst01Count;

    const avgFps = this.totalMeasuredMs > 0 ? (n * 1000) / this.totalMeasuredMs : 0;
    const minFps = worstFrameMs > 0 ? 1000 / worstFrameMs : 0;
    const low1Fps = meanWorst1Ms > 0 ? 1000 / meanWorst1Ms : 0;
    const low01Fps = meanWorst01Ms > 0 ? 1000 / meanWorst01Ms : 0;

    const avgUpdateMs = updSum / n;
    const p95UpdateMs = percentileSorted(sortedUpdate, 0.95);
    const avgRenderMs = renSum / n;
    const p95RenderMs = percentileSorted(sortedRender, 0.95);

    const score = computeBenchmarkScore(avgFps, low1Fps, p95Ms, over50, over100);
    const grade = computeBenchmarkGrade(avgFps, low1Fps);
    const worstCauseIdx = this.causeId[worstIdx];
    const worstFrameCause = BENCHMARK_CAUSE_LABELS[worstCauseIdx] ?? 'frame';

    const makePhaseStats = (idx: BenchmarkPhaseCode, phase: BenchmarkPhaseId): BenchmarkPhaseStats => ({
      phase,
      sampleCount: phaseCounts[idx],
      avgFps: phaseSums[idx] > 0 ? round1((phaseCounts[idx] * 1000) / phaseSums[idx]) : 0,
      worstFrameMs: round1(phaseWorst[idx]),
    });

    const bossBreakdown: Partial<Record<BossKind, BenchmarkPhaseStats>> = {};
    let hasBossBreakdown = false;
    for (let b = 0; b < BENCHMARK_BOSS_LIST.length; b++) {
      const code = b + 1;
      if (bossCounts[code] > 0) {
        hasBossBreakdown = true;
        const kind = BENCHMARK_BOSS_LIST[b];
        bossBreakdown[kind] = {
          phase: b < 3 ? 'miniboss' : 'boss',
          sampleCount: bossCounts[code],
          avgFps: bossSums[code] > 0 ? round1((bossCounts[code] * 1000) / bossSums[code]) : 0,
          worstFrameMs: round1(bossWorst[code]),
        };
      }
    }

    return {
      quality: meta.quality,
      durationMeasuredSec: round1(this.totalMeasuredMs / 1000),
      sampleCount: n,
      avgFps: round1(avgFps),
      minFps: round1(minFps),
      low1Fps: round1(low1Fps),
      low01Fps: round1(low01Fps),
      p50Ms: round1(p50Ms),
      p95Ms: round1(p95Ms),
      p99Ms: round1(p99Ms),
      worstFrameMs: round1(worstFrameMs),
      worstFrameCause,
      framesOver33ms: over33,
      framesOver50ms: over50,
      framesOver100ms: over100,
      avgUpdateMs: round2(avgUpdateMs),
      p95UpdateMs: round2(p95UpdateMs),
      avgRenderMs: round2(avgRenderMs),
      p95RenderMs: round2(p95RenderMs),
      phases: {
        common: makePhaseStats(0, 'common'),
        miniboss: makePhaseStats(1, 'miniboss'),
        boss: makePhaseStats(2, 'boss'),
      },
      bossBreakdown: hasBossBreakdown ? bossBreakdown : undefined,
      shipsTested: [...BENCHMARK_SHIP_SEQUENCE],
      peakEntities: {
        bullets: this.maxBullets,
        enemies: this.maxEnemies,
        particles: this.maxParticles,
        sparks: this.maxSparks,
      },
      heapStartMb: this.heapStartBytes !== null ? round1(this.heapStartBytes / (1024 * 1024)) : null,
      heapEndMb: this.heapEndBytes !== null ? round1(this.heapEndBytes / (1024 * 1024)) : null,
      score,
      grade,
      meta,
    };
  }
}

export function loadBenchmarkHistory(): BenchmarkRunReport[] {
  try {
    const raw = localStorage.getItem(BENCHMARK_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BenchmarkRunReport =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BenchmarkRunReport).id === 'string' &&
        Array.isArray((item as BenchmarkRunReport).results)
    );
  } catch {
    return [];
  }
}

export function saveBenchmarkRunToHistory(report: BenchmarkRunReport): BenchmarkRunReport[] {
  const existing = loadBenchmarkHistory().filter((r) => r.id !== report.id);
  const next = [report, ...existing].slice(0, BENCHMARK_MAX_HISTORY);
  try {
    localStorage.setItem(BENCHMARK_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
  return next;
}

export function findPreviousPassDelta(
  history: readonly BenchmarkRunReport[],
  current: BenchmarkPassResult,
  currentRunId: string
): BenchmarkPassDelta | null {
  for (let i = 0; i < history.length; i++) {
    const run = history[i];
    if (run.id === currentRunId) continue;
    const match = run.results.find((r) => r.quality === current.quality);
    if (match) {
      return {
        avgFpsDelta: round1(current.avgFps - match.avgFps),
        low1FpsDelta: round1(current.low1Fps - match.low1Fps),
        worstFrameMsDelta: round1(current.worstFrameMs - match.worstFrameMs),
        scoreDelta: Math.round(current.score - match.score),
      };
    }
  }
  return null;
}

export function computeOverallReportScore(results: readonly BenchmarkPassResult[]): {
  score: number;
  grade: BenchmarkGrade;
} {
  if (results.length === 0) return { score: 0, grade: 'D' };
  let scoreSum = 0;
  let avgFpsSum = 0;
  let low1Sum = 0;
  for (const r of results) {
    scoreSum += r.score;
    avgFpsSum += r.avgFps;
    low1Sum += r.low1Fps;
  }
  const n = results.length;
  return {
    score: Math.round(scoreSum / n),
    grade: computeBenchmarkGrade(avgFpsSum / n, low1Sum / n),
  };
}

export function formatBenchmarkClipboardText(report: BenchmarkRunReport, lang: Lang): string {
  const isPt = lang === 'pt';
  const lines: string[] = [];
  const overall = computeOverallReportScore(report.results);
  const firstMeta = report.results[0]?.meta;

  lines.push(`=== SOLARIS BENCHMARK v${report.appVersion} ===`);
  lines.push(`${isPt ? 'Data' : 'Date'}: ${report.timestampIso}`);
  if (report.results.length > 1) {
    lines.push(`${isPt ? 'Nota geral' : 'Overall score'}: ${overall.score}/100 (${overall.grade})`);
  }
  if (firstMeta) {
    lines.push(`${isPt ? 'Dispositivo' : 'Device'}: ${firstMeta.userAgentSummary}`);
    lines.push(
      `${isPt ? 'Hardware' : 'Hardware'}: ${firstMeta.hardwareConcurrency ?? '?'} cores | RAM: ${firstMeta.deviceMemoryGb !== null ? `${firstMeta.deviceMemoryGb} GB` : 'N/A'}`
    );
    lines.push(
      `${isPt ? 'Tela' : 'Screen'}: ${firstMeta.screenWidth}x${firstMeta.screenHeight} | DPR: ${firstMeta.devicePixelRatio}`
    );
    lines.push(
      `${isPt ? 'Limite de FPS' : 'FPS limit'}: ${firstMeta.fpsLimit === 0 ? (isPt ? 'Automático' : 'Auto') : firstMeta.fpsLimit}`
    );
  }

  const qualityLabel = (q: EffectiveQuality) =>
    isPt
      ? q === 'high'
        ? 'Alta'
        : q === 'medium'
          ? 'Média'
          : 'Baixa'
      : q === 'high'
        ? 'High'
        : q === 'medium'
          ? 'Medium'
          : 'Low';

  for (const res of report.results) {
    lines.push('');
    lines.push(`--- ${isPt ? 'Qualidade' : 'Quality'}: ${qualityLabel(res.quality)} (${res.meta.canvasWidth}x${res.meta.canvasHeight}) ---`);
    lines.push(`${isPt ? 'Nota' : 'Score'}: ${res.score}/100 (${res.grade})`);
    lines.push(`${isPt ? 'FPS médio' : 'Avg FPS'}: ${res.avgFps}`);
    lines.push(`${isPt ? 'FPS mínimo' : 'Min FPS'}: ${res.minFps}`);
    lines.push(`1% low FPS: ${res.low1Fps}`);
    lines.push(`0.1% low FPS: ${res.low01Fps}`);
    lines.push(`${isPt ? 'Tempo de quadro p50 / p95 / p99' : 'Frame time p50 / p95 / p99'}: ${res.p50Ms} / ${res.p95Ms} / ${res.p99Ms} ms`);
    lines.push(`${isPt ? 'Pior quadro' : 'Worst frame'}: ${res.worstFrameMs} ms (${formatBenchmarkCause(res.worstFrameCause, lang)})`);
    lines.push(`${isPt ? 'Quadros >33ms / >50ms / >100ms' : 'Frames >33ms / >50ms / >100ms'}: ${res.framesOver33ms} / ${res.framesOver50ms} / ${res.framesOver100ms}`);
    lines.push(`Update (${isPt ? 'médio / p95' : 'avg / p95'}): ${res.avgUpdateMs} / ${res.p95UpdateMs} ms`);
    lines.push(`Render (${isPt ? 'médio / p95' : 'avg / p95'}): ${res.avgRenderMs} / ${res.p95RenderMs} ms`);
    lines.push(
      `${isPt ? 'Fase Comum (5-30s)' : 'Common Phase (5-30s)'}: ${res.phases.common.avgFps} FPS (${isPt ? 'pior' : 'worst'} ${res.phases.common.worstFrameMs} ms)`
    );
    lines.push(
      `${isPt ? 'Fase Mini-Chefe (30-50s)' : 'Mini-Boss Phase (30-50s)'}: ${res.phases.miniboss.avgFps} FPS (${isPt ? 'pior' : 'worst'} ${res.phases.miniboss.worstFrameMs} ms)`
    );
    lines.push(
      `${isPt ? 'Fase Boss (50-75s)' : 'Boss Phase (50-75s)'}: ${res.phases.boss.avgFps} FPS (${isPt ? 'pior' : 'worst'} ${res.phases.boss.worstFrameMs} ms)`
    );
    if (res.shipsTested && res.shipsTested.length > 0) {
      lines.push(
        `${isPt ? 'Naves testadas' : 'Ships tested'}: ${res.shipsTested.map((s) => BENCHMARK_SHIP_DISPLAY_NAMES[s]).join(', ')}`
      );
    }
    if (res.bossBreakdown) {
      const miniParts: string[] = [];
      const mainParts: string[] = [];
      for (const kind of BENCHMARK_BOSS_LIST) {
        const entry = res.bossBreakdown[kind];
        if (!entry) continue;
        const label = BENCHMARK_BOSS_DISPLAY_NAMES[kind][isPt ? 'pt' : 'en'];
        const part = `${label} ${entry.avgFps} FPS (${entry.worstFrameMs} ms)`;
        if (entry.phase === 'miniboss') miniParts.push(part);
        else mainParts.push(part);
      }
      if (miniParts.length > 0) {
        lines.push(`${isPt ? 'Mini-Chefes' : 'Mini-Bosses'}: ${miniParts.join(' | ')}`);
      }
      if (mainParts.length > 0) {
        lines.push(`Bosses: ${mainParts.join(' | ')}`);
      }
    }
    lines.push(
      `${isPt ? 'Pico de entidades' : 'Peak entities'}: ${res.peakEntities.bullets} ${isPt ? 'balas' : 'bullets'}, ${res.peakEntities.enemies} ${isPt ? 'inimigos' : 'enemies'}, ${res.peakEntities.particles} ${isPt ? 'partículas' : 'particles'}, ${res.peakEntities.sparks} ${isPt ? 'faíscas' : 'sparks'}`
    );
    if (res.heapStartMb !== null && res.heapEndMb !== null) {
      lines.push(`JS Heap: ${res.heapStartMb} MB -> ${res.heapEndMb} MB`);
    }
  }

  return lines.join('\n');
}

export function loadIsolationHistory(): IsolationBenchmarkReport[] {
  try {
    const raw = localStorage.getItem(ISOLATION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is IsolationBenchmarkReport =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as IsolationBenchmarkReport).id === 'string' &&
        Array.isArray((item as IsolationBenchmarkReport).scenes)
    );
  } catch {
    return [];
  }
}

export function saveIsolationRunToHistory(
  report: IsolationBenchmarkReport
): IsolationBenchmarkReport[] {
  const existing = loadIsolationHistory().filter((r) => r.id !== report.id);
  const next = [report, ...existing].slice(0, BENCHMARK_MAX_HISTORY);
  try {
    localStorage.setItem(ISOLATION_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
  return next;
}

export function formatIsolationClipboardText(
  report: IsolationBenchmarkReport,
  lang: Lang
): string {
  const isPt = lang === 'pt';
  const sceneName = (id: IsolationSceneId) => {
    switch (id) {
      case 'bg':
        return isPt ? 'A · Só fundo' : 'A · Background only';
      case 'bg_player':
        return isPt ? 'B · Fundo + nave' : 'B · Background + ship';
      case 'bg_player_20':
        return isPt ? 'C · + 20 inimigos' : 'C · + 20 enemies';
      case 'bg_player_56':
        return isPt ? 'D · + 56 inimigos + partículas' : 'D · + 56 enemies + particles';
    }
  };
  const qName = isPt
    ? report.quality === 'high'
      ? 'Alta'
      : report.quality === 'medium'
        ? 'Média'
        : 'Baixa'
    : report.quality === 'high'
      ? 'High'
      : report.quality === 'medium'
        ? 'Medium'
        : 'Low';

  const lines: string[] = [
    `=== SOLARIS ISOLATION BENCHMARK v${report.appVersion} ===`,
    `${isPt ? 'Data' : 'Date'}: ${report.timestampIso}`,
    `${isPt ? 'Qualidade' : 'Quality'}: ${qName} (${report.canvasWidth}x${report.canvasHeight})`,
    `${isPt ? 'Dispositivo' : 'Device'}: ${report.meta.userAgentSummary}`,
    '',
  ];

  for (const s of report.scenes) {
    lines.push(
      `${sceneName(s.scene)}: ${s.avgFps} FPS (1% low ${s.low1Fps} | p95 ${s.p95Ms} ms | ${isPt ? 'pior' : 'worst'} ${s.worstFrameMs} ms [${formatBenchmarkCause(s.worstFrameCause, lang)}] | upd ${s.avgUpdateMs} ms | ren ${s.avgRenderMs} ms)`
    );
  }
  return lines.join('\n');
}

export function loadDiagnosticHistory(): DiagnosticBenchmarkReport[] {
  try {
    const raw = localStorage.getItem(DIAGNOSTIC_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DiagnosticBenchmarkReport =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as DiagnosticBenchmarkReport).id === 'string' &&
        Array.isArray((item as DiagnosticBenchmarkReport).scenes)
    );
  } catch {
    return [];
  }
}

export function saveDiagnosticRunToHistory(
  report: DiagnosticBenchmarkReport
): DiagnosticBenchmarkReport[] {
  const existing = loadDiagnosticHistory().filter((r) => r.id !== report.id);
  const next = [report, ...existing].slice(0, BENCHMARK_MAX_HISTORY);
  try {
    localStorage.setItem(DIAGNOSTIC_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
  return next;
}

export function formatDiagnosticClipboardText(
  report: DiagnosticBenchmarkReport,
  lang: Lang
): string {
  const isPt = lang === 'pt';
  const sceneName = (id: DiagnosticSceneId) => {
    switch (id) {
      case 'diag_empty_raf':
        return isPt ? '0 · Teto do aparelho (rAF vazio)' : '0 · Device ceiling (empty rAF)';
      case 'diag_clear_no_hud':
        return isPt ? '1 · Canvas limpo (sem HUD)' : '1 · Clean canvas (no HUD)';
      case 'diag_bg_no_hud':
        return isPt ? '2 · Fundo (A) sem HUD' : '2 · Background (A) no HUD';
      case 'diag_bg_hud':
        return isPt ? '3 · Fundo (A) com HUD' : '3 · Background (A) with HUD';
      case 'diag_bg_no_desync':
        return isPt ? '4 · Fundo (A) desynchronized:false' : '4 · Background (A) desynchronized:false';
      case 'diag_c_no_damage_fx':
        return isPt ? '5 · Cena C sem efeitos de dano' : '5 · Scene C no damage FX';
      case 'diag_c_muted':
        return isPt ? '6 · Cena C com som desligado' : '6 · Scene C muted audio';
    }
  };
  const qName = isPt
    ? report.quality === 'high'
      ? 'Alta'
      : report.quality === 'medium'
        ? 'Média'
        : 'Baixa'
    : report.quality === 'high'
      ? 'High'
      : report.quality === 'medium'
        ? 'Medium'
        : 'Low';

  const batStr =
    report.env.batteryLevel !== null
      ? `${report.env.batteryLevel}% (${
          report.env.batteryCharging === true
            ? isPt
              ? 'carregando'
              : 'charging'
            : report.env.batteryCharging === false
              ? isPt
                ? 'bateria'
                : 'discharging'
              : 'N/A'
        })`
      : 'N/A';
  const saveDataStr =
    report.env.saveData === null ? 'N/A' : report.env.saveData ? 'true' : 'false';

  const lines: string[] = [
    `=== SOLARIS DIAGNOSTIC BENCHMARK v${report.appVersion} ===`,
    `${isPt ? 'Data' : 'Date'}: ${report.timestampIso}`,
    `${isPt ? 'Qualidade' : 'Quality'}: ${qName} (${report.canvasWidth}x${report.canvasHeight})`,
    `${isPt ? 'Dispositivo' : 'Device'}: ${report.meta.userAgentSummary}`,
    `${isPt ? 'Bateria' : 'Battery'}: ${batStr} | visibility: ${report.env.visibilityState} | saveData: ${saveDataStr} | reducedMotion: ${report.env.reducedMotion}`,
  ];
  if (report.env.lowBatteryThrottleSuspected) {
    lines.push(
      isPt
        ? 'AVISO: Teto do aparelho (cena 0) <= 35 FPS — Chrome possivelmente em modo de economia de bateria!'
        : 'WARNING: Device ceiling (scene 0) <= 35 FPS — Chrome may be in battery saver mode!'
    );
  }
  lines.push('');

  for (const s of report.scenes) {
    lines.push(
      `${sceneName(s.scene)}: ${s.avgFps} FPS (p95 ${s.p95Ms} ms | ${isPt ? 'pior' : 'worst'} ${s.worstFrameMs} ms [${formatBenchmarkCause(s.worstFrameCause, lang)}] | upd ${s.avgUpdateMs} ms | ren ${s.avgRenderMs} ms)`
    );
  }
  return lines.join('\n');
}
