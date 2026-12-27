import playerFrontSpriteUrl from '../assets/images/solaris_cockpit_closeup.webp';
import { translate, type Lang } from '../i18n';
import { GameAudio } from './audio';
import {
  BENCHMARK_BOSS_TO_CODE,
  BENCHMARK_COMMON_END_SEC,
  BENCHMARK_DIAGNOSTIC_SCENES,
  BENCHMARK_DIAGNOSTIC_SCENE_SEC,
  BENCHMARK_ISOLATION_SCENES,
  BENCHMARK_ISOLATION_SCENE_SEC,
  BENCHMARK_MAINBOSS_SEQUENCE,
  BENCHMARK_MINIBOSS_END_SEC,
  BENCHMARK_MINIBOSS_SEQUENCE,
  BENCHMARK_SEED,
  BENCHMARK_SHIP_SEQUENCE,
  BENCHMARK_TOTAL_SEC,
  BENCHMARK_WARMUP_SEC,
  BenchmarkPassResult,
  BenchmarkPhaseCode,
  BenchmarkProgress,
  BenchmarkRecorder,
  DiagnosticBenchmarkReport,
  DiagnosticProgress,
  DiagnosticSceneId,
  DiagnosticSceneResult,
  IsolationBenchmarkReport,
  IsolationProgress,
  IsolationSceneResult,
  collectDeviceMetadata,
  collectDiagnosticEnvironment,
  getAppVersion,
  mulberry32,
  readJsHeapUsedBytes,
} from './benchmark';
import type { CutsceneController, CutsceneHost } from './cutscene';
import { BOSS_TAGLINES } from '../data/lore';
import { PALETTE, getAlphaRgba } from './palette';
import {
  SaveSummary,
  SolarisSaveData,
  cancelScheduledSave,
  clearSave,
  loadSave,
  loadSaveSummary,
  scheduleSave,
  toSaveSummary,
  writeSaveNow,
} from './save';
import {
  DEFAULT_SHIELD_COLOR_ID,
  DEFAULT_SHIP_ID,
  DEFAULT_SKIN_ID,
  DEFAULT_THRUSTER_COLOR_ID,
  HangarData,
  MAX_SKIN_CACHE_PAIRS,
  SHIP_DEFS,
  SKIN_DEFS,
  SKIN_IDS,
  SpritePairCanvas,
  THRUSTER_COLOR_DEFS,
  buildShipSkinSpritePair,
  computePrismaVolley,
  evaluateHangarUnlocks,
  isValidShieldColorId,
  isValidThrusterColorId,
  loadHangarData,
  saveHangarData,
} from './hangar';
import {
  computeAccuracyPct,
  createZeroKillsByType,
  hasCollectorUpgradeSet,
  loadStats,
  recordCompletedRun,
  unlockAchievementNow,
} from './stats';
import {
  AchievementId,
  BossKind,
  Bullet,
  HangarUnlockToast,
  ShieldColorId,
  ShipId,
  SkinId,
  ThrusterColorId,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_KEYBOARD_CONTROL_SETTINGS,
  DEFAULT_MOBILE_CONTROL_SETTINGS,
  ENEMY_TYPE_COUNT,
  ENEMY_TYPE_INDEX,
  EffectiveQuality,
  Enemy,
  EnemyType,
  FloatingText,
  FpsSample,
  GameState,
  GameplaySettings,
  GraphicsSettings,
  HudSnapshot,
  KeyBindingSlot,
  RunSummaryData,
  KeyboardControlSettings,
  MobileControlSettings,
  Particle,
  ParticleKind,
  Shockwave,
  Spark,
  Star,
  UPGRADE_CATALOG,
  UPGRADE_DEFS_BY_ID,
  UpgradeChoice,
  UpgradeId,
  UpgradeRarityCounts,
  UpgradeTier,
  getBossKindForWave,
  isMainBossKind,
} from './types';
import {
  MAX_UPGRADE_REROLLS,
  PITY_SCREEN_THRESHOLD,
  STARTING_UPGRADE_REROLLS,
  computeEmergencyRepairHeal,
  computeHullMaxHpDelta,
  computeLevelGainForChoice,
  computeSentinelRepairHeal,
  getBossCycleForWave,
  hasRareOrLegendary,
  rollUpgradeChoices,
} from './upgradeRarity';
import {
  type GameMode,
  type ModifierId,
  computeScoreMultiplier,
  createSeededRng,
  getDailySeed,
  recordDailyBest,
} from './modes';

import {
  MINI_BOSS_BASE_HP,
  MINI_BOSS_HP_STEP,
  MINI_BOSS_SPEED,
  MINI_BOSS_SCORE_PER_TIER,
  BOSS_BASE_HP,
  BOSS_HP_STEP,
  BOSS_SPEED,
  BOSS_SCORE_PER_TIER,
  BOSS_CYCLE_HP_BONUS,
  BOSS_CYCLE_BULLET_SPEED_BONUS,
  BOSS_CYCLE_BULLET_SPEED_CAP,
  BOSS_ESCORT_BASE,
  BOSS_ESCORT_MAX,
  BOSS_CONTACT_COOLDOWN,
  BOSS_LOW_QUALITY_BULLET_MULT,
  BOSS_LOW_QUALITY_MAX_ENEMIES,
  BOSS_MEDIUM_QUALITY_MAX_ENEMIES,
  BOSS_HIGH_QUALITY_MAX_ENEMIES,
  REAPER_DASH_COUNT,
  REAPER_DASH_SPEED,
  ECLIPSE_PULL_STRENGTH,
  ECLIPSE_PULL_RADIUS,
  ECLIPSE_LASER_LENGTH,
  ECLIPSE_LASER_HALF_WIDTH,
  ECLIPSE_LASER_SWEEP_ARC,
  ECLIPSE_LASER_DURATION,
  BOSS_PALETTE_COLOR,
  BOSS_RADIUS_BY_KIND,
  BOSS_NAME_KEYS,
  getBossPhaseStep,
} from './bosses';
import {
  HIGH_SCORE_KEY,
  PARTICLE_POOL_SIZE,
  SHOCKWAVE_POOL_SIZE,
  ENEMY_POOL_SIZE,
  BULLET_POOL_SIZE,
  SPARK_POOL_SIZE,
  FLOATING_TEXT_POOL_SIZE,
  DASH_TRAIL_POOL_SIZE,
  GRAZE_BASE_BONUS,
  GRAZE_COMBO_COOLDOWN,
  GRAZE_GLOW_POOL_SIZE,
  BOSS_SLOWMO_SCALE,
  BOSS_SLOWMO_HOLD_SEC,
  BOSS_SLOWMO_RECOVER_SEC,
  MINIBOSS_SLOWMO_SCALE,
  MINIBOSS_SLOWMO_HOLD_SEC,
  MINIBOSS_SLOWMO_RECOVER_SEC,
  LOW_QUALITY_SLOWMO_SCALE,
  LOW_QUALITY_SLOWMO_HOLD_SEC,
  LOW_QUALITY_SLOWMO_RECOVER_SEC,
  CHAIN_EXPLOSION_RADIUS,
  CHAIN_EXPLOSION_DELAY,
  CHAIN_MAX_LINKS,
  CHAIN_MAX_ACTIVE,
  CHAIN_QUEUE_CAPACITY,
  CHAIN_DAMAGE_MULT,
  DECOMPRESSION_RUPTURE_TIMES,
  BOSS_DEATH_DELAY,
  BOSS_EXPLOSION_TIMES,
  EMPTY_UPGRADE_CHOICES,
  EMPTY_UPGRADES,
  REPAIR_VIBRATE_PATTERN,
  COMMON_SCORE_BASES,
  MARKER_RESIZE,
  MARKER_QUALITY,
  MARKER_WAVE,
  MARKER_EMIT_HUD,
  MARKER_SPAWN_ENEMY,
  MARKER_SPAWN_BOSS,
  MARKER_BG_CACHE,
  MARKER_NEBULA_CACHE,
  MARKER_GLOW_SPRITE,
  MARKER_BOSS_CACHE,
  MARKER_SCENERY_CACHE,
  MARKER_IMAGE_LOAD,
  MARKER_AUDIO_FETCH,
  MARKER_DECODE_AUDIO,
  MARKER_SPARK_PICKUP,
  MARKER_DAMAGE,
  MARKER_REPAIR,
} from './constants';


const SPRITE_URLS = {
  PLAYER: '/src/assets/images/solaris_player_ship.webp',
  PLAYER_FRONT: playerFrontSpriteUrl,
  SCOUT: '/src/assets/images/solaris_enemy_scout.webp',
  STRIKER: '/src/assets/images/solaris_enemy_striker.webp',
  BASTION: '/src/assets/images/solaris_enemy_bastion.webp',
  SPLITTER: '/src/assets/images/solaris_enemy_splitter.webp',
  WRAITH: '/src/assets/images/solaris_enemy_wraith.webp',
  LANCER: '/src/assets/images/solaris_enemy_lancer.webp',
  AEGIS: '/src/assets/images/solaris_enemy_aegis.webp',
  PRISM: '/src/assets/images/solaris_enemy_prism.webp',
} as const;

const BOSS_SPRITE_URLS: Record<BossKind, string> = {
  SENTINEL: '/src/assets/images/solaris_boss_sentinel.webp',
  REAPER: '/src/assets/images/solaris_boss_reaper.webp',
  PRISM_MOTHER: '/src/assets/images/solaris_boss_prism_mother.webp',
  DREADNOUGHT: '/src/assets/images/solaris_boss_dreadnought.webp',
  HYDRA: '/src/assets/images/solaris_boss_hydra.webp',
  ECLIPSE: '/src/assets/images/solaris_boss_eclipse.webp',
};

type SpritePair = {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
};

function quantizeHudRatio(val: number): number {
  return Math.round(Math.max(0, Math.min(1, val)) * 50) / 50;
}

const TITLE_WARMUP_GLOW_COLORS = [
  '#E85D4A',
  '#FF7B66',
  '#E8B84B',
  '#3EC1B0',
  '#F4EFE6',
  '#7AE4FF',
  '#E888FF',
  '#FFFDF7',
  '#F6D379',
  '#8A2691',
  '#C83C5C',
  '#F6B2FF',
  '#FFFFFF',
  '#9CF2FF',
  '#5CE1FF',
] as const;
const TITLE_WARMUP_GLOW_RADII = [8, 16, 24, 32, 40, 48, 64, 128] as const;
const TITLE_WARMUP_EXTRA_GLOWS: ReadonlyArray<readonly [string, number]> = [
  ['#FF7B66', 96],
  ['#E888FF', 72],
  ['#E8B84B', 56],
  ['#E85D4A', 48],
  ['#F6D379', 80],
  ['#F8C8EB', 128],
  ['#FFDCEE', 128],
] as const;
const TITLE_WARMUP_ENEMY_VARIANTS: ReadonlyArray<readonly [EnemyType, 0 | 1]> = [
  ['SCOUT', 0],
  ['MINI_SCOUT', 0],
  ['STRIKER', 0],
  ['STRIKER', 1],
  ['BASTION', 0],
  ['SPLITTER', 0],
  ['WRAITH', 0],
  ['LANCER', 0],
  ['LANCER', 1],
  ['AEGIS', 0],
  ['PRISM', 0],
] as const;

type BossHullCacheEntry = {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  logicalHalfSize: number;
};

type EnemyThrusterSpriteEntry = {
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
  logicalW: number;
  logicalH: number;
};

type RotatedSpriteSheet = {
  canvas: HTMLCanvasElement;
  frames: number;
  cellPx: number;
  logicalSize: number;
  half: number;
};

type ShockwaveSpriteEntry = {
  canvas: HTMLCanvasElement;
  size: number;
  half: number;
};

const ENEMY_RENDER_TYPES: readonly EnemyType[] = [
  'SCOUT',
  'MINI_SCOUT',
  'STRIKER',
  'BASTION',
  'SPLITTER',
  'WRAITH',
  'LANCER',
  'AEGIS',
  'PRISM',
  'MINI_BOSS',
  'BOSS',
] as const;

const ENEMY_TYPE_TO_BUCKET: Record<EnemyType, number> = {
  SCOUT: 0,
  MINI_SCOUT: 1,
  STRIKER: 2,
  BASTION: 3,
  SPLITTER: 4,
  WRAITH: 5,
  LANCER: 6,
  AEGIS: 7,
  PRISM: 8,
  MINI_BOSS: 9,
  BOSS: 10,
};

const ENEMY_DRAW_SIZE_BY_BUCKET = [46, 32, 54, 68, 56, 52, 60, 74, 62, 68, 104] as const;

// Hull breach points in player ship local space (+X = nose, +Y = starboard)
const DECOMPRESSION_VENTS = [
  { x: 10, y: -4, angle: -2.1 },   // Forward port breach
  { x: -4, y: 15, angle: 1.45 },   // Starboard wing pod
  { x: -6, y: -15, angle: -1.65 }, // Port wing pod
  { x: -19, y: 2, angle: 2.85 },   // Rear thruster housing
];

// Biomas de cenário: a cada 10 ondas a nebulosa muda de família de cores (índices em nebulaPalettes).
const BIOME_NEBULA_POOLS: readonly (readonly number[])[] = [
  [0, 1, 2, 3, 4, 5], // 1-10: origem (qualquer paleta, como sempre foi)
  [3, 1], // 11-20: Anel Gélido (azuis e ciano)
  [2, 5], // 21-30: Tempestade Solar (âmbar e rubro)
  [0, 4], // 31-40: Vazio Violeta (violeta e magenta)
];

// Tempo máximo (ms) que a música do menu espera o aquecimento de caches terminar.
const TITLE_MUSIC_MAX_WAIT_MS = 4000;

// Salto de bioma (hiperespaço) ao mudar de cenário: carga, clarão (troca escondida) e chegada.
const BIOME_JUMP_PEAK_SEC = 1.0; // nave entra no portal de entrada e clarão atinge o pico
const BIOME_JUMP_ARRIVE_SEC = 1.15; // nave emerge do portal de saída (sob o clarão)
const BIOME_JUMP_CURVE_SEC = 1.7; // tempo da curva de saída
const BIOME_JUMP_SETTLE_DUR_SEC = 1.3; // tempo para assentar no centro
const BIOME_JUMP_SETTLE_SEC = BIOME_JUMP_ARRIVE_SEC + BIOME_JUMP_CURVE_SEC; // 2.85s
const BIOME_JUMP_TOTAL_SEC = BIOME_JUMP_SETTLE_SEC + BIOME_JUMP_SETTLE_DUR_SEC; // 4.15s
const BIOME_JUMP_PORTAL_CLOSE_START_SEC = BIOME_JUMP_ARRIVE_SEC + 0.15; // 1.30s
const BIOME_JUMP_PORTAL_CLOSE_SEC = 1.1; // portal de saída se desfaz em 1,1 s
const BIOME_JUMP_THRUSTER_SEC = 1.8; // chama forte (1,85) por 1,8 s, depois normal
const BIOME_JUMP_ZOOM_PEAK = 1.2; // aproximação da câmera na troca de bioma

export class SolarisEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: GameAudio;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onCutsceneComplete?: () => void;
  private onFpsSample?: (sample: FpsSample) => void;
  private onEffectiveQualityChange?: (quality: EffectiveQuality, autoReduced: boolean) => void;
  private tutorialActive = false;
  private tutorialStep: 0 | 1 | 2 | 3 = 0;
  private tutorialMoveDist = 0;
  private tutorialHits = 0;
  private gameMode: GameMode = 'standard';
  private activeModifiers: ModifierId[] = [];
  private scoreMultiplier = 1;
  private goldenShowerTimer = 0;

  private rafId: number | null = null;
  private lastTime = 0;
  private fpsLimitAccumulatorMs = 0;
  private fpsLimitLastRafMs = 0;
  private fpsWindowStart = 0;
  private fpsFrameCount = 0;
  private fpsUpdateMsSum = 0;
  private fpsRenderMsSum = 0;
  private readonly fpsPeakBuckets = new Float64Array(6);
  private readonly fpsPeakCauseBuckets: Array<string | null> = [null, null, null, null, null, null];
  private fpsPeakBucketIdx = 0;
  private fpsCurrentBucketMaxMs = 0;
  private fpsCurrentBucketCause: string | null = null;
  private fpsLastActiveFrameTime = 0;
  private debugProfilingEnabled = false;
  private randFn: () => number = Math.random;
  private rand(): number {
    return this.randFn();
  }
  /**
   * Sorteio "de jogabilidade" (ondas, posições e comportamento dos inimigos, cartas, drops).
   * No Desafio Diário vem de um gerador semeado e refeito a cada onda, independente do FPS;
   * nos outros modos é idêntico ao rand() de sempre. O visual usa sempre rand().
   */
  private gameplayRngFn: (() => number) | null = null;
  private grand(): number {
    return this.gameplayRngFn ? this.gameplayRngFn() : this.randFn();
  }
  /** Sorteio do comportamento de UM inimigo (cada um tem seu gerador, então a ordem de quadros não importa). */
  private erand(e: Enemy): number {
    if (!this.gameplayRngFn) return this.randFn();
    const s = (e.rngState = (e.rngState + 0x6d2b79f5) >>> 0);
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  private activeParticleCount = 0;

  // Benchmark Mode state (completely isolated from saves, high scores, and user settings)
  private benchmarkActive = false;
  private benchmarkQualities: EffectiveQuality[] = [];
  private benchmarkPassIndex = 0;
  private benchmarkElapsedSec = 0;
  private benchmarkPhaseStage: 0 | 1 | 2 | 3 = 0;
  private benchmarkSubStage = -1;
  private benchmarkActiveBossKind: BossKind | null = null;
  private benchmarkLastProgressEmitMs = 0;
  private benchmarkDashTimer = 3.2;
  private benchmarkEscortTimer = 0;
  private benchmarkResults: BenchmarkPassResult[] = [];
  private benchmarkRecorder: BenchmarkRecorder | null = null;
  private benchmarkSavedHighScore = 0;
  private benchmarkSavedGraphics: GraphicsSettings | null = null;
  private benchmarkSavedEffectiveQuality: EffectiveQuality = 'high';
  private benchmarkPendingFinish = false;
  private benchmarkCallbacks: {
    onProgress?: (progress: BenchmarkProgress) => void;
    onComplete?: (results: BenchmarkPassResult[]) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  } | null = null;

  // Isolation Benchmark state (4 x 10s isolated deterministic scenes)
  private isolationActive = false;
  private isolationSceneIndex = 0;
  private isolationElapsedSec = 0;
  private isolationLastProgressEmitMs = 0;
  private isolationPendingFinish = false;
  private isolationResults: IsolationSceneResult[] = [];
  private isolationSavedHighScore = 0;
  private isolationSavedGraphics: GraphicsSettings | null = null;
  private isolationSavedEffectiveQuality: EffectiveQuality = 'medium';
  private isolationCallbacks: {
    onProgress?: (progress: IsolationProgress) => void;
    onComplete?: (report: IsolationBenchmarkReport) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  } | null = null;

  // Diagnostic Benchmark state (7 x 8s hardware/compositor/DOM isolation diagnostic)
  private diagnosticActive = false;
  private diagnosticFinalizing = false;
  private diagnosticSceneIndex = 0;
  private diagnosticElapsedSec = 0;
  private diagnosticLastProgressEmitMs = 0;
  private diagnosticPendingFinish = false;
  private diagnosticResults: DiagnosticSceneResult[] = [];
  private diagnosticSavedHighScore = 0;
  private diagnosticSavedGraphics: GraphicsSettings | null = null;
  private diagnosticSavedEffectiveQuality: EffectiveQuality = 'medium';
  private diagOriginalCanvas: HTMLCanvasElement | null = null;
  private diagOriginalCtx: CanvasRenderingContext2D | null = null;
  private diagnosticCallbacks: {
    onProgress?: (progress: DiagnosticProgress) => void;
    onComplete?: (report: DiagnosticBenchmarkReport) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  } | null = null;

  private isAutomatedTest(): boolean {
    return this.benchmarkActive || this.isolationActive || this.diagnosticActive;
  }

  private profFrameSeq = 0;
  private profFrameMarkers = 0;
  private profAsyncMarkers = 0;
  private profEventMask = 0;
  private profDamageMs = 0;
  private profSparkMs = 0;
  private profRepairMs = 0;
  private profEmitHudCalls = 0;
  private profEmitHudSent = 0;
  private profEmitHudMs = 0;
  private profPendingMask = 0;
  private profPendingSeq = 0;
  private profPendingStartNow = 0;
  private profPendingUpdateMs = 0;
  private profPendingRenderMs = 0;
  private profPendingDamageMs = 0;
  private profPendingSparkMs = 0;
  private profPendingRepairMs = 0;
  private profPendingEmitHudMs = 0;
  private profPendingEmitHudCalls = 0;
  private profPendingEmitHudSent = 0;
  private profEventHistory: Array<{
    frame: number;
    events: string;
    updateMs: number;
    renderMs: number;
    nextRafDeltaMs: number;
    damageMs: number;
    sparkMs: number;
    repairMs: number;
    emitHudMs: number;
    emitHudCalls: number;
    emitHudSent: number;
  }> = [];
  private profSpikeHistory: Array<{
    frame: number;
    state: GameState;
    frameDeltaMs: number;
    updateMs: number;
    renderMs: number;
    cause: string;
    markers: string;
  }> = [];
  private lastLoopErrorLogAt = 0;
  private autoWindowStart = 0;
  private autoFrameCount = 0;
  private autoFrameTimes = new Float32Array(240);
  private autoFrameTimestamps = new Float64Array(240);
  private autoFrameSortScratch = new Float32Array(240);
  private autoFrameWriteIdx = 0;
  private autoFrameTotal = 0;
  private autoLastEvalAt = 0;
  private autoSlowSinceMs = 0;
  private autoFastSinceMs = 0;
  private autoCooldownUntil = 0;
  private pendingAutoQuality: EffectiveQuality | null = null;
  private autoWarmupUntil = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private gpuWarmCanvas: HTMLCanvasElement | null = null;
  private gpuWarmCtx: CanvasRenderingContext2D | null = null;

  // Game state
  private state: GameState = 'TITLE_MENU';
  private score = 0;
  private highScore = 0;
  private newRecord = false;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0;
  private readonly comboDuration = 4.2;

  private wave = 1;
  private waveSpawnQueue: EnemyType[] = [];
  private spawnTimer = 0;
  private waveCooldown = 0;
  private waveBanner: string | null = null;
  private waveBannerTimer = 0;
  private kills = 0;
  private arenaZoom = 1;

  // Juice
  private hitstopTimer = 0;
  private timeScale = 1;
  private slowMoStartScale = 1;
  private slowMoHoldTimer = 0;
  private slowMoRecoverTimer = 0;
  private slowMoRecoverDuration = BOSS_SLOWMO_RECOVER_SEC;
  private shakeIntensity = 0;
  private shakePhase = 0;
  private phaseShakeTimer = 0;
  private damageFlashTimer = 0;
  private readonly damageFlashDuration = 0.38;
  private damagePulseId = 0;
  private repairAnimTimer = 0;
  private readonly repairAnimDuration = 1.4;
  private repairPulseId = 0;
  private repairMoteAccum = 0;
  private hullHealProgress = 0;
  private ambientTime = 0;
  private sceneryAnimTime = 0;
  private sceneryHalfToggle = false;
  private titleMenuFrameRendered = false;
  private titleMenuMusicRequested = false;
  private titleMenuFirstFrameAt = 0;

  // Boss death staging & run-only upgrades (zero per-frame allocations)
  private bossDeathTimer = 0;
  private bossDeathX = 0;
  private bossDeathY = 0;
  private bossDeathKind: BossKind = 'SENTINEL';
  private bossDeathSubIndex = 0;
  private pendingBossClear = false;
  private defeatedBossKinds = new Set<BossKind>();
  private offeredExclusiveCards = new Set<UpgradeId>();
  private upgrades: Record<string, number> = {};
  private upgradesVersion = 0;
  private upgradeTier: UpgradeTier | null = null;
  private upgradeChoices: UpgradeChoice[] = [];
  private upgradeRerolls = STARTING_UPGRADE_REROLLS;
  private upgradeRerollSeq = 0;
  private upgradeNoRareStreak = 0;
  private upgradeUsedRerollThisScreen = false;
  private readonly upgradeCandidateScratch: UpgradeId[] = [];
  private emergencyRepairCooldownWaves = 0;
  private emergencyRepairHealAmount = 3;
  private dashTrailSpawnAccum = 0;
  private countdownTimer = 0;
  private lastCountdownInt = 0;
  private pausedFromState: 'PLAYING' | 'COUNTDOWN' = 'PLAYING';
  private onSaveChanged?: (summary: SaveSummary | null) => void;
  private onAchievementUnlocked?: (id: AchievementId) => void;
  private sceneryBiome = -1;
  private biomeJumpT = -1; // <0 = inativo
  private biomeJumpPending = false; // cenário novo ainda não aplicado
  private biomeJumpFromX = 0;
  private biomeJumpFromY = 0;
  private biomeJumpFromAngle = -Math.PI / 2;
  private biomeJumpEntryX = 0;
  private biomeJumpEntryY = 0;
  private biomeJumpEntryAngle = -Math.PI / 2;
  private biomeJumpZoomStart = 1;
  private onRunComplete?: (summary: RunSummaryData) => void;

  // Run-level counters (zero per-frame allocations)
  private runElapsedTime = 0;
  private runMaxWave = 1;
  private readonly runKillsByType: number[] = createZeroKillsByType();
  private runMiniBossesDefeated = 0;
  private runBossesDefeated = 0;
  private runDamageTaken = 0;
  private runSparksCollected = 0;
  private runDashesUsed = 0;
  private runGrazes = 0;
  private grazeComboCooldown = 0;
  private readonly grazeGlows: Array<{ active: boolean; x: number; y: number; life: number; maxLife: number }> = [];
  private grazeGlowCursor = 0;
  private readonly chainQueue: Array<{
    active: boolean;
    x: number;
    y: number;
    delay: number;
    depth: number;
    slot: number;
    color: string;
  }> = [];
  private readonly chainSlotPending: number[] = [];
  private readonly chainKillIds: number[] = [];
  private runShotsFired = 0;
  private runShotsHit = 0;
  private runUpgradeRarityCounts: UpgradeRarityCounts = { common: 0, rare: 0, legendary: 0 };
  private runRerollsUsed = 0;
  private runLastDamageSource: EnemyType | null = null;
  private runBossWaveDamageTaken = 0;
  private runMaxComboHits = 0;
  private runUnlockedAchievements: AchievementId[] = [];
  private runUnlockedHangarItems: HangarUnlockToast[] = [];
  private lastRunSummary: RunSummaryData | null = null;

  // Hangar (ships, skins, offscreen recolor cache)
  private hangarData: HangarData;
  private activeShipId: ShipId = DEFAULT_SHIP_ID;
  private activeSkinId: SkinId = DEFAULT_SKIN_ID;
  private activeThrusterColor: ThrusterColorId = DEFAULT_THRUSTER_COLOR_ID;
  private bastilhaWaveShieldReady = false;
  private onHangarUnlock?: (item: HangarUnlockToast) => void;
  private skinSpriteCache = new Map<string, SpritePairCanvas>();
  private skinWarmQueue: SkinId[] = [];
  private skinWarmIdleHandle: number | null = null;
  private customShipSprites = new Map<ShipId, SpritePairCanvas>();
  private customShipLoading = new Set<ShipId>();

  // Dramatic Player Destruction Sequence
  private playerDying = false;
  private playerDetonated = false;
  private playerDeathTimer = 0;
  private playerVentAccum = 0;
  private playerSubBlastIndex = 0;
  private playerDeathSpinVel = 0;
  private resizeObserver: ResizeObserver | null = null;
  private rotated90 = false;

  // Player
  private player = {
    x: 640,
    y: 360,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 15,
    hp: 4,
    maxHp: 4,
    invulnTimer: 0,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown: 1.3,
    dashBufferTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    overdriveCharge: 0, // 0..100
    overdriveTimer: 0,
    overdriveDuration: 5.5,
    scaleX: 1,
    scaleY: 1,
    recoil: 0,
  };

  // Input state
  private heldInputs = new Set<string>();
  private inputSuspended = false;
  private mouseX = 640;
  private mouseY = 360;
  private mouseMovedRecently = false;

  // Touch twin-stick state
  private touchMode = false;
  private readonly isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia?.('(pointer: coarse)').matches);
  private readonly stickBaseRadius = 56;
  private moveTouch: {
    id: number;
    originX: number;
    originY: number;
    currX: number;
    currY: number;
    dx: number;
    dy: number;
  } | null = null;
  private aimTouch: {
    id: number;
    originX: number;
    originY: number;
    currX: number;
    currY: number;
    dx: number;
    dy: number;
  } | null = null;

  // Cached transparent sprites (normal + ivory hit-flash silhouette)
  private sprites: Partial<Record<keyof typeof SPRITE_URLS, SpritePair>> = {};
  private glowSpriteCache = new Map<string, Array<HTMLCanvasElement | undefined>>();
  private glowSpriteCacheCount = 0;
  private enemyThrusterCache = new Map<string, EnemyThrusterSpriteEntry>();
  private enemyCombinedCache = new Map<string, EnemyThrusterSpriteEntry>();
  private enemyRotatedSheetCache = new Map<string, RotatedSpriteSheet>();
  private playerBulletSheetCache = new Map<string, RotatedSpriteSheet>();
  private enemyBulletSpriteCache = new Map<string, { canvas: HTMLCanvasElement; half: number }>();
  private enemyOrbRingSprite: HTMLCanvasElement | null = null;
  private starDotSprite: HTMLCanvasElement | null = null;
  private particleCircleCache = new Map<string, HTMLCanvasElement>();
  private particleStarSheetCache = new Map<string, RotatedSpriteSheet>();
  private particleShardSheetCache = new Map<string, RotatedSpriteSheet>();
  private particleArcSheetCache = new Map<string, RotatedSpriteSheet>();
  private shockwaveSpriteCache = new Map<string, ShockwaveSpriteEntry>();
  private offscreenIndicatorCache = new Map<string, HTMLCanvasElement>();
  private overdriveSparkSheet: RotatedSpriteSheet | null = null;
  private repairRingSprite: HTMLCanvasElement | null = null;
  private repairCrossSprite: HTMLCanvasElement | null = null;
  private floatingTextCache = new Map<
    string,
    { canvas: HTMLCanvasElement; w: number; h: number; originX: number; originY: number }
  >();
  private astrolabeCache: {
    minDim: number;
    texScale: number;
    quality: EffectiveQuality;
    outerCanvas: HTMLCanvasElement;
    outerHalf: number;
    midCanvas: HTMLCanvasElement;
    midHalf: number;
    innerCanvas: HTMLCanvasElement;
    innerHalf: number;
    expandCanvas: HTMLCanvasElement;
    expandHalf: number;
    combinedLowCanvas: HTMLCanvasElement | null;
  } | null = null;
  private bossHullCacheQuality: EffectiveQuality | null = null;
  private bossHullCacheDpr = 0;
  private bossHullCacheMap = new Map<string, BossHullCacheEntry>();
  private activeBossSprite: {
    kind: BossKind;
    normal: HTMLCanvasElement;
    flash: HTMLCanvasElement;
  } | null = null;
  private loadingBossSpriteKind: BossKind | null = null;
  private bossSpriteLoadToken = 0;
  private readonly isLowMemDevice: boolean = (() => {
    if (typeof navigator === 'undefined') return false;
    const devMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return typeof devMem === 'number' && devMem > 0 && devMem <= 2;
  })();
  private cutsceneBeamSprites: HTMLCanvasElement[] | null = null;
  private cutsceneRingSprites: HTMLCanvasElement[] | null = null;
  private cutsceneController: CutsceneController | null = null;
  private cutsceneLoadPromise: Promise<CutsceneController> | null = null;
  private cutsceneHost: CutsceneHost | null = null;
  private cutsceneStarted = false;
  private cutsceneIdleScheduled = false;
  private cutsceneIdleHandle: number | null = null;
  private destroyed = false;
  private titleWarmUpStage = 0;
  private titleWarmUpSubIdx = 0;
  private titleWarmUpDpr = 0;
  private titleWarmUpMaxDim = 0;
  private titleWarmUpDone = false;

  // Entities & Object Pools (pre-allocated to eliminate runtime GC pauses)
  private nextEnemyId = 1;
  private enemies: Enemy[] = [];
  private freeEnemies: Enemy[] = [];
  private readonly enemyRenderBuckets: [
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
    Enemy[],
  ] = [[], [], [], [], [], [], [], [], [], [], []];
  private bullets: Bullet[] = [];
  private freeBullets: Bullet[] = [];
  private sparks: Spark[] = [];
  private freeSparks: Spark[] = [];
  private floatingTexts: FloatingText[] = [];
  private freeFloatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private readonly particleScratchIndices: number[] = [];
  private readonly offscreenSelectedEnemies: Enemy[] = [];
  private readonly offscreenSelectedScores: number[] = [];
  private readonly enemyChargeScratch: Enemy[] = [];
  private readonly enemyHpBarScratch: Enemy[] = [];
  private shockwaves: Shockwave[] = [];
  private shockwaveCursor = 0;
  private readonly dashTrailPool: Array<{
    active: boolean;
    x: number;
    y: number;
    radius: number;
    life: number;
    maxLife: number;
    damage: number;
  }> = [];
  private dashTrailCursor = 0;
  private pointerScratch = { x: 0, y: 0 };
  private stars: Star[] = [];
  private warpStreaks: Array<{
    angle: number;
    z: number;
    speed: number;
    color: string;
    thickness: number;
    foreground: boolean;
  }> = [];

  private readonly plusScoreCache = new Map<number, string>();
  private damageVignetteCanvas: HTMLCanvasElement | null = null;
  private damageVignetteW = 0;
  private damageVignetteH = 0;
  private shakeTransformActive = false;
  private lastShakeSx = Number.NaN;
  private lastShakeSy = Number.NaN;
  private lastOffscreenDistMeters = -1;
  private lastOffscreenDistLabel = '';
  private renderWs = 1;
  private renderWtX = 0;
  private renderWtY = 0;
  private viewMinX = 0;
  private viewMaxX = 1280;
  private viewMinY = 0;
  private viewMaxY = 720;

  private hudSyncTimer = 0;
  private lastHudEmitMs = Number.NEGATIVE_INFINITY;
  private lastSentHud: HudSnapshot | null = null;
  private inUpdateStep = false;
  private hudDirty = false;
  private lang: Lang = 'pt';
  private screenShakeScale = 1;
  private showOffscreenIndicators = true;
  private mobileControls: MobileControlSettings = {
    movePos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.movePos },
    aimPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.aimPos },
    dashPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.dashPos },
    stickScale: DEFAULT_MOBILE_CONTROL_SETTINGS.stickScale,
    dashScale: DEFAULT_MOBILE_CONTROL_SETTINGS.dashScale,
    fixedSticks: DEFAULT_MOBILE_CONTROL_SETTINGS.fixedSticks,
    opacity: DEFAULT_MOBILE_CONTROL_SETTINGS.opacity,
  };
  private keyboardControls: KeyboardControlSettings = {
    moveUp: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveUp },
    moveDown: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveDown },
    moveLeft: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveLeft },
    moveRight: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveRight },
    shoot: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.shoot },
    dash: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.dash },
    pause: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.pause },
    mute: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.mute },
  };
  private graphics: GraphicsSettings = { ...DEFAULT_GRAPHICS_SETTINGS };
  private effectiveQuality: EffectiveQuality = 'medium';

  // Randomized per-match Combat Zone Scenery (guaranteed dispersed & non-overlapping)
  private combatNebula: {
    normX: number;
    normY: number;
    scale: number;
    rotation: number;
    coreRgb: string;
    midRgb: string;
    accentRgb: string;
    lobes: Array<{
      dx: number;
      dy: number;
      rx: number;
      ry: number;
      rot: number;
      colorIdx: 0 | 1 | 2;
      alpha: number;
    }>;
  } = {
    normX: 0.25,
    normY: 0.3,
    scale: 0.44,
    rotation: 0.3,
    coreRgb: '109, 40, 217',
    midRgb: '217, 70, 239',
    accentRgb: '56, 189, 248',
    lobes: [],
  };

  private bgCacheCanvas: HTMLCanvasElement | null = null;
  private bgCacheW = 0;
  private bgCacheH = 0;
  private nebulaCache: {
    canvas: HTMLCanvasElement;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    maxDim: number;
    quality: EffectiveQuality;
  } | null = null;

  private sceneryBodies: Array<
    | {
        kind: 'planet';
        normX: number;
        normY: number;
        scale: number;
        clearance: number;
        lightAngle: number;
        litHex: string;
        midHex: string;
        darkHex: string;
        rimRgb: string;
        bandRgb: string;
        hasRings: boolean;
        ringTilt: number;
      }
    | {
        kind: 'moon';
        normX: number;
        normY: number;
        scale: number;
        clearance: number;
        lightAngle: number;
        litHex: string;
        midHex: string;
        darkHex: string;
        rimRgb: string;
        craters: Array<{ dx: number; dy: number; r: number }>;
      }
    | {
        kind: 'star_body';
        normX: number;
        normY: number;
        scale: number;
        clearance: number;
        coreHex: string;
        coronaRgb: string;
        rayAngle: number;
        pulseOffset: number;
      }
    | {
        kind: 'black_hole';
        normX: number;
        normY: number;
        scale: number;
        clearance: number;
        diskTilt: number;
        accretionRgb: string;
        secondaryRgb: string;
        hotRgb: string;
        spinDir: 1 | -1;
        flareSide: 1 | -1;
        debris: Array<{
          angleOffset: number;
          orbitMul: number;
          speed: number;
          sizeMul: number;
          rotOffset: number;
          rotSpeed: number;
          pts: Array<{ a: number; r: number }>;
        }>;
      }
  > = [];

  private sceneryBodyCaches: Array<
    | {
        kind: 'simple';
        br: number;
        quality: EffectiveQuality;
        dpr: number;
        canvas: HTMLCanvasElement;
        halfSize: number;
      }
    | {
        kind: 'black_hole';
        br: number;
        quality: EffectiveQuality;
        dpr: number;
        halfSize: number;
        backCanvas: HTMLCanvasElement;
        frontCanvas: HTMLCanvasElement;
        streakCanvas: HTMLCanvasElement | null;
        streakHalfW: number;
        streakHalfH: number;
      }
    | null
  > = [];

  constructor(
    canvas: HTMLCanvasElement,
    audio: GameAudio,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onCutsceneComplete?: () => void,
    onFpsSample?: (sample: FpsSample) => void,
    onEffectiveQualityChange?: (quality: EffectiveQuality, autoReduced: boolean) => void
  ) {
    this.canvas = canvas;
    // Keep desynchronized disabled: on Android 10 / Adreno GPUs it breaks swap-chain buffering and drops FPS ~40%
    const context =
      canvas.getContext('2d', { alpha: false, desynchronized: false }) ??
      canvas.getContext('2d', { alpha: false }) ??
      canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;
    this.onCutsceneComplete = onCutsceneComplete;
    this.onFpsSample = onFpsSample;
    this.onEffectiveQualityChange = onEffectiveQualityChange;
    this.audio.setPerfMarkerCallback((marker) => {
      this.profAsyncMarkers |=
        marker === 'audioFetch' ? MARKER_AUDIO_FETCH : MARKER_DECODE_AUDIO;
    });
    this.generateCombatScenery();

    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY) || '0');
      if (Number.isFinite(saved) && saved > 0) this.highScore = saved;
    } catch {
      this.highScore = 0;
    }

    this.hangarData = loadHangarData();
    this.activeShipId = this.hangarData.selectedShip;
    this.activeSkinId = this.hangarData.selectedSkin;
    this.activeThrusterColor = this.hangarData.thrusterColor ?? DEFAULT_THRUSTER_COLOR_ID;

    for (let i = 0; i < COMMON_SCORE_BASES.length; i++) {
      const base = COMMON_SCORE_BASES[i];
      for (let combo = 1; combo <= 8; combo++) {
        const gained = Math.round(base * combo);
        if (!this.plusScoreCache.has(gained)) {
          this.plusScoreCache.set(gained, `+${gained}`);
        }
      }
    }

    // Initialize fixed-size object pools (zero runtime allocations during combat)
    for (let i = 0; i < ENEMY_POOL_SIZE; i++) {
      this.freeEnemies.push({
        id: 0,
        type: 'SCOUT',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: 16,
        hp: 1,
        maxHp: 1,
        hitFlash: 0,
        aiState: 'APPROACH',
        aiTimer: 0,
        targetAngle: 0,
        spin: 0,
        rngState: 0,
        phase: 1,
        lastPhaseFx: 1,
        phaseSparkTimer: 0,
        bossKind: undefined,
        patternIndex: 0,
        dashHitCooldown: 0,
        bossContactCooldown: 0,
        bossSubStep: 0,
        bossTimer: 0,
        bossAngle2: 0,
      });
    }
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      this.freeBullets.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 4,
        damage: 1,
        fromPlayer: true,
        life: 0,
        color: PALETTE.brass,
        pierceLeft: 0,
        lastHitEnemyId: 0,
        prevHitEnemyId: 0,
        sourceType: undefined,
        isSideShot: false,
        grazed: false,
      });
    }
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      this.freeSparks.push({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        value: 15,
        kind: 'overdrive',
      });
    }
    for (let i = 0; i < FLOATING_TEXT_POOL_SIZE; i++) {
      this.freeFloatingTexts.push({
        x: 0,
        y: 0,
        vy: -38,
        text: '',
        color: PALETTE.ivory,
        life: 0,
        maxLife: 0.7,
      });
    }
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        kind: 'spark',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        growth: 0,
        angle: 0,
        vAngle: 0,
        life: 0,
        maxLife: 1,
        color: PALETTE.brass,
        drag: 0.94,
      });
    }
    for (let i = 0; i < GRAZE_GLOW_POOL_SIZE; i++) {
      this.grazeGlows.push({
        active: false,
        x: 0,
        y: 0,
        life: 0,
        maxLife: 0.22,
      });
    }
    for (let i = 0; i < CHAIN_QUEUE_CAPACITY; i++) {
      this.chainQueue.push({
        active: false,
        x: 0,
        y: 0,
        delay: 0,
        depth: 0,
        slot: -1,
        color: PALETTE.brass,
      });
    }
    for (let i = 0; i < CHAIN_MAX_ACTIVE; i++) {
      this.chainSlotPending.push(0);
    }
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 80,
        life: 0,
        maxLife: 0.4,
        color: PALETTE.brass,
        lineWidth: 2,
        astrolabe: false,
        rotation: 0,
      });
    }
    for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
      this.dashTrailPool.push({
        active: false,
        x: 0,
        y: 0,
        radius: 20,
        life: 0,
        maxLife: 0.75,
        damage: 1,
      });
    }

    this.resize();
    this.initStars();
    this.initWarpStreaks();
    this.loadAllSprites();
    this.bindEvents();
    this.emitHud();
  }

  private initWarpStreaks(): void {
    this.warpStreaks = [];
    const warpPalette = [
      '#FFFFFF',
      '#F4EFE6',
      '#F6D379',
      '#E888FF',
      '#FF6B9D',
      '#6EE7E0',
      '#C084FC',
    ];
    for (let i = 0; i < 280; i++) {
      this.warpStreaks.push({
        angle: Math.random() * Math.PI * 2,
        z: 0.03 + Math.random() * 0.97,
        speed: 0.9 + Math.random() * 1.55,
        color: warpPalette[Math.floor(Math.random() * warpPalette.length)],
        thickness: 0.75 + Math.random() * 1.85,
        foreground: i % 5 === 0,
      });
    }
  }

  private loadAllSprites(): void {
    (Object.keys(SPRITE_URLS) as Array<keyof typeof SPRITE_URLS>).forEach((key) => {
      const targetSize = key === 'PLAYER_FRONT' ? 768 : 256;
      this.loadSpritePair(key, SPRITE_URLS[key], targetSize);
    });
  }

  private warmTextureToGpu(source: CanvasImageSource | null | undefined): void {
    if (!source || typeof document === 'undefined') return;
    try {
      if (!this.gpuWarmCanvas) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        this.gpuWarmCanvas = c;
        this.gpuWarmCtx = c.getContext('2d');
      }
      this.gpuWarmCtx?.drawImage(source, 0, 0, 1, 1);
    } catch {
      // Ignore transient canvas warm-up failures
    }
  }

  private loadSpritePair(key: keyof typeof SPRITE_URLS, src: string, maxDim: number): void {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    let processed = false;
    const handleReady = () => {
      if (processed || this.destroyed) return;
      processed = true;
      this.profAsyncMarkers |= MARKER_IMAGE_LOAD;
      const aspect = img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
      const outW = aspect >= 1 ? maxDim : Math.max(1, Math.round(maxDim * aspect));
      const outH = aspect >= 1 ? Math.max(1, Math.round(maxDim / aspect)) : maxDim;

      const normal = document.createElement('canvas');
      normal.width = outW;
      normal.height = outH;
      const nctx = normal.getContext('2d');
      if (!nctx) return;

      nctx.drawImage(img, 0, 0, outW, outH);
      const imgData = nctx.getImageData(0, 0, outW, outH);
      const data = imgData.data;

      // Preserve pre-cut RGBA PNG transparency (e.g. cleaned Núcleo sprite) without eating dark outlines
      const hasNativeAlpha =
        data[3] < 245 || data[(outW - 1) * 4 + 3] < 245 || data[(outW * (outH - 1)) * 4 + 3] < 245;

      if (!hasNativeAlpha) {
        // Auto-detect background color from top-left corner (supports pure black or pure white backdrops)
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];
        const isLightBg = bgR > 200 && bgG > 200 && bgB > 200;
        const threshold = isLightBg ? 46 : 30;

        const totalPixels = outW * outH;
        const visited = new Uint8Array(totalPixels);
        const queue = new Int32Array(totalPixels);
        let head = 0;
        let tail = 0;

        const isBg = (idx: number): boolean => {
          const o = idx * 4;
          const dr = Math.abs(data[o] - bgR);
          const dg = Math.abs(data[o + 1] - bgG);
          const db = Math.abs(data[o + 2] - bgB);
          return dr < threshold && dg < threshold && db < threshold;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= outW || y < 0 || y >= outH) return;
          const idx = y * outW + x;
          if (visited[idx]) return;
          if (!isBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < outW; x++) {
          enqueue(x, 0);
          enqueue(x, outH - 1);
        }
        for (let y = 0; y < outH; y++) {
          enqueue(0, y);
          enqueue(outW - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % outW;
          const y = (idx - x) / outW;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Soften 1px anti-alias fringe touching transparent exterior
        for (let y = 1; y < outH - 1; y++) {
          for (let x = 1; x < outW - 1; x++) {
            const idx = y * outW + x;
            if (visited[idx]) continue;
            const touchesBg =
              visited[idx - 1] || visited[idx + 1] || visited[idx - outW] || visited[idx + outW];
            if (touchesBg) {
              const o = idx * 4;
              const dist =
                (Math.abs(data[o] - bgR) + Math.abs(data[o + 1] - bgG) + Math.abs(data[o + 2] - bgB)) /
                3;
              if (dist < threshold + 28) {
                data[o + 3] = Math.round(Math.min(255, (dist / (threshold + 28)) * 210));
              }
            }
          }
        }

        nctx.putImageData(imgData, 0, 0);
      }

      // Create cached ivory hit-flash silhouette
      const flash = document.createElement('canvas');
      flash.width = outW;
      flash.height = outH;
      const fctx = flash.getContext('2d');
      if (fctx) {
        fctx.drawImage(normal, 0, 0);
        fctx.globalCompositeOperation = 'source-in';
        fctx.fillStyle = PALETTE.ivory;
        fctx.fillRect(0, 0, outW, outH);
      }

      this.sprites[key] = { normal, flash };
      this.warmTextureToGpu(normal);
      this.warmTextureToGpu(flash);
      if (key === 'PLAYER') {
        this.scheduleSkinWarmQueue();
      }
    };
    img.onload = handleReady;
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().then(handleReady).catch(() => {
        // Fallback to onload handler
      });
    }
  }

  private getSkinCacheKey(shipId: ShipId, skinId: SkinId): string {
    return `${shipId}:${skinId}`;
  }

  private getBaseShipNormalCanvas(shipId: ShipId): HTMLCanvasElement | null {
    const custom = this.customShipSprites.get(shipId);
    if (custom) return custom.normal;
    const base = this.sprites.PLAYER;
    return base ? base.normal : null;
  }

  private loadCustomShipSpriteIfNeeded(shipId: ShipId): void {
    const url = SHIP_DEFS[shipId].spriteUrl;
    if (!url || this.customShipSprites.has(shipId) || this.customShipLoading.has(shipId)) return;
    this.customShipLoading.add(shipId);
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    let processed = false;
    const handleReady = () => {
      if (processed || this.destroyed) return;
      processed = true;
      this.customShipLoading.delete(shipId);
      const maxDim = 256;
      const aspect =
        img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
      const outW = aspect >= 1 ? maxDim : Math.max(1, Math.round(maxDim * aspect));
      const outH = aspect >= 1 ? Math.max(1, Math.round(maxDim / aspect)) : maxDim;
      const normal = document.createElement('canvas');
      normal.width = outW;
      normal.height = outH;
      const nctx = normal.getContext('2d');
      if (!nctx) return;
      nctx.drawImage(img, 0, 0, outW, outH);
      const flash = document.createElement('canvas');
      flash.width = outW;
      flash.height = outH;
      const fctx = flash.getContext('2d');
      if (fctx) {
        fctx.drawImage(normal, 0, 0);
        fctx.globalCompositeOperation = 'source-in';
        fctx.fillStyle = PALETTE.ivory;
        fctx.fillRect(0, 0, outW, outH);
      }
      this.customShipSprites.set(shipId, { normal, flash });
      this.warmTextureToGpu(normal);
      this.warmTextureToGpu(flash);
      // Clear cached recolors for this ship so they rebuild with the custom sprite
      for (const skinId of SKIN_IDS) {
        this.skinSpriteCache.delete(this.getSkinCacheKey(shipId, skinId));
      }
      if (this.activeShipId === shipId) {
        this.scheduleSkinWarmQueue();
      }
    };
    img.onload = handleReady;
    img.onerror = () => {
      this.customShipLoading.delete(shipId);
    };
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().then(handleReady).catch(() => {
        // Fallback to onload handler
      });
    }
  }

  private setSkinCacheEntry(key: string, pair: SpritePairCanvas): void {
    if (this.skinSpriteCache.has(key)) {
      this.skinSpriteCache.delete(key);
    }
    this.skinSpriteCache.set(key, pair);
    while (this.skinSpriteCache.size > MAX_SKIN_CACHE_PAIRS) {
      const oldestKey = this.skinSpriteCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.skinSpriteCache.delete(oldestKey);
    }
  }

  private getOrBuildActiveShipSpritePair(): SpritePairCanvas | undefined {
    const shipId =
      this.isAutomatedTest() && !this.benchmarkActive ? DEFAULT_SHIP_ID : this.activeShipId;
    const skinId = this.isAutomatedTest() ? DEFAULT_SKIN_ID : this.activeSkinId;
    if (shipId === DEFAULT_SHIP_ID && skinId === DEFAULT_SKIN_ID) {
      return this.sprites.PLAYER;
    }
    const key = this.getSkinCacheKey(shipId, skinId);
    const cached = this.skinSpriteCache.get(key);
    if (cached) return cached;
    // Fallback to default sprite while idle queue finishes recoloring
    return this.sprites.PLAYER;
  }

  private cancelSkinWarmQueue(): void {
    if (this.skinWarmIdleHandle === null) return;
    const cancelIdle = (
      window as Window & { cancelIdleCallback?: (id: number) => void }
    ).cancelIdleCallback;
    if (typeof cancelIdle === 'function') {
      try {
        cancelIdle(this.skinWarmIdleHandle);
      } catch {
        clearTimeout(this.skinWarmIdleHandle);
      }
    } else {
      clearTimeout(this.skinWarmIdleHandle);
    }
    this.skinWarmIdleHandle = null;
  }

  private scheduleSkinWarmQueue(): void {
    if (this.destroyed || this.isAutomatedTest()) return;
    const shipId = this.activeShipId;
    this.loadCustomShipSpriteIfNeeded(shipId);
    if (!this.getBaseShipNormalCanvas(shipId)) return;

    // Warm active skin first, then remaining skins
    const ordered: SkinId[] = [this.activeSkinId];
    for (let i = 0; i < SKIN_IDS.length; i++) {
      const s = SKIN_IDS[i];
      if (s !== this.activeSkinId) ordered.push(s);
    }
    this.skinWarmQueue = ordered.filter(
      (s) => !this.skinSpriteCache.has(this.getSkinCacheKey(shipId, s))
    );
    if (this.skinWarmQueue.length === 0) return;
    this.enqueueNextSkinWarm();
  }

  private enqueueNextSkinWarm(): void {
    if (this.destroyed || this.skinWarmIdleHandle !== null || this.skinWarmQueue.length === 0) {
      return;
    }
    const runOne = () => {
      this.skinWarmIdleHandle = null;
      if (this.destroyed || this.isAutomatedTest()) return;
      const nextSkin = this.skinWarmQueue.shift();
      if (!nextSkin) return;
      const shipId = this.activeShipId;
      const cacheKey = this.getSkinCacheKey(shipId, nextSkin);
      if (!this.skinSpriteCache.has(cacheKey)) {
        const baseNormal = this.getBaseShipNormalCanvas(shipId);
        if (baseNormal) {
          const built = buildShipSkinSpritePair(
            baseNormal,
            SKIN_DEFS[nextSkin],
            SHIP_DEFS[shipId]
          );
          if (built) {
            this.setSkinCacheEntry(cacheKey, built);
          }
        }
      }
      if (this.skinWarmQueue.length > 0) {
        this.enqueueNextSkinWarm();
      }
    };
    const reqIdle = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      }
    ).requestIdleCallback;
    if (typeof reqIdle === 'function') {
      try {
        this.skinWarmIdleHandle = reqIdle(runOne, { timeout: 600 });
        return;
      } catch {
        // Fallback below
      }
    }
    this.skinWarmIdleHandle = window.setTimeout(runOne, 0);
  }

  public getHangarData(): HangarData {
    return {
      v: this.hangarData.v,
      selectedShip: this.hangarData.selectedShip,
      selectedSkin: this.hangarData.selectedSkin,
      shieldColor: this.hangarData.shieldColor ?? DEFAULT_SHIELD_COLOR_ID,
      thrusterColor: this.hangarData.thrusterColor ?? DEFAULT_THRUSTER_COLOR_ID,
      unlockedShips: [...this.hangarData.unlockedShips],
      unlockedSkins: [...this.hangarData.unlockedSkins],
      bestWaveByShip: { ...this.hangarData.bestWaveByShip },
    };
  }

  public setOnHangarUnlock(cb: ((item: HangarUnlockToast) => void) | undefined): void {
    this.onHangarUnlock = cb;
  }

  public equipShip(shipId: ShipId): boolean {
    if (this.isAutomatedTest()) return false;
    if (!this.hangarData.unlockedShips.includes(shipId)) return false;
    this.hangarData = { ...this.hangarData, selectedShip: shipId };
    this.activeShipId = shipId;
    saveHangarData(this.hangarData);
    this.audio.preloadShotSamples(shipId);
    this.scheduleSkinWarmQueue();
    this.emitHud();
    return true;
  }

  public equipSkin(skinId: SkinId): boolean {
    if (this.isAutomatedTest()) return false;
    if (!this.hangarData.unlockedSkins.includes(skinId)) return false;
    this.hangarData = { ...this.hangarData, selectedSkin: skinId };
    this.activeSkinId = skinId;
    saveHangarData(this.hangarData);
    this.scheduleSkinWarmQueue();
    this.emitHud();
    return true;
  }

  public equipShieldColor(colorId: ShieldColorId): boolean {
    if (this.isAutomatedTest()) return false;
    if (!isValidShieldColorId(colorId)) return false;
    this.hangarData = { ...this.hangarData, shieldColor: colorId };
    saveHangarData(this.hangarData);
    return true;
  }

  public equipThrusterColor(colorId: ThrusterColorId): boolean {
    if (this.isAutomatedTest()) return false;
    if (!isValidThrusterColorId(colorId)) return false;
    this.hangarData = { ...this.hangarData, thrusterColor: colorId };
    this.activeThrusterColor = colorId;
    saveHangarData(this.hangarData);
    return true;
  }

  private getActiveThrusterColor(): ThrusterColorId {
    return this.isAutomatedTest() ? DEFAULT_THRUSTER_COLOR_ID : this.activeThrusterColor;
  }

  public getShipPreviewCanvas(shipId: ShipId, skinId: SkinId): HTMLCanvasElement | null {
    const key = this.getSkinCacheKey(shipId, skinId);
    const cached = this.skinSpriteCache.get(key);
    if (cached) return cached.normal;
    this.loadCustomShipSpriteIfNeeded(shipId);
    const baseNormal = this.getBaseShipNormalCanvas(shipId);
    if (!baseNormal) return null;
    if (shipId === DEFAULT_SHIP_ID && skinId === DEFAULT_SKIN_ID) {
      return baseNormal;
    }
    const built = buildShipSkinSpritePair(baseNormal, SKIN_DEFS[skinId], SHIP_DEFS[shipId]);
    if (!built) return baseNormal;
    // Preview cache stays bounded to MAX_SKIN_CACHE_PAIRS
    this.setSkinCacheEntry(key, built);
    return built.normal;
  }

  private initStars(): void {
    this.stars = [];
    const count = 130;
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.8 + Math.random() * 1.6,
        depth: 0.15 + Math.random() * 0.7,
        alpha: 0.25 + Math.random() * 0.65,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private getRenderScale(): number {
    const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (this.effectiveQuality === 'low') return 0.7;
    if (this.effectiveQuality === 'medium') return 0.9;
    const highCap = this.isLowMemDevice ? 1.0 : 1.25;
    return Math.min(deviceDpr, highCap);
  }

  private computeBackingMetrics(w: number, h: number): { bw: number; bh: number; scale: number } {
    const targetScale = this.getRenderScale();
    const rawW = Math.max(640, w * targetScale);
    const bw = Math.max(640, Math.round(rawW / 2) * 2);
    const scale = w > 0 ? bw / w : targetScale;
    const bh = Math.max(2, Math.round((h * scale) / 2) * 2);
    return { bw, bh, scale };
  }

  private isCanvasDownscaled(): boolean {
    return this.dpr < 0.99;
  }

  private getMaxLiveEnemies(): number {
    if (this.effectiveQuality === 'low') return 28;
    if (this.effectiveQuality === 'medium') return 36;
    return 48;
  }

  private resetAutoQualityWindow(now: number, warmupMs = 0): void {
    this.autoWindowStart = now;
    this.autoFrameCount = 0;
    this.autoFrameWriteIdx = 0;
    this.autoFrameTotal = 0;
    this.autoLastEvalAt = now;
    this.autoSlowSinceMs = 0;
    this.autoFastSinceMs = 0;
    if (warmupMs > 0) {
      this.autoWarmupUntil = Math.max(this.autoWarmupUntil, now + warmupMs);
    }
  }

  private computeAutoQualityP95(now: number): number {
    const cutoff = now - 3000;
    const cap = this.autoFrameTimes.length;
    const count = Math.min(this.autoFrameTotal, cap);
    let n = 0;
    for (let i = 0; i < count; i++) {
      if (this.autoFrameTimestamps[i] >= cutoff) {
        this.autoFrameSortScratch[n++] = this.autoFrameTimes[i];
      }
    }
    if (n < 12) return 0;
    // Insertion sort on <= 240 floats (zero heap allocations)
    for (let i = 1; i < n; i++) {
      const key = this.autoFrameSortScratch[i];
      let j = i - 1;
      while (j >= 0 && this.autoFrameSortScratch[j] > key) {
        this.autoFrameSortScratch[j + 1] = this.autoFrameSortScratch[j];
        j--;
      }
      this.autoFrameSortScratch[j + 1] = key;
    }
    const idx = Math.min(n - 1, Math.floor((n - 1) * 0.95));
    return this.autoFrameSortScratch[idx];
  }

  private applyPendingAutoQualityIfReady(now: number): void {
    const target = this.pendingAutoQuality;
    if (!target) return;
    if (this.graphics.quality !== 'auto' || this.isAutomatedTest()) {
      this.pendingAutoQuality = null;
      return;
    }
    if (target === this.effectiveQuality) {
      this.pendingAutoQuality = null;
      return;
    }
    if (now < this.autoCooldownUntil) return;
    const prevRank =
      this.effectiveQuality === 'high' ? 2 : this.effectiveQuality === 'medium' ? 1 : 0;
    const nextRank = target === 'high' ? 2 : target === 'medium' ? 1 : 0;
    const isDowngrade = nextRank < prevRank;
    this.effectiveQuality = target;
    this.pendingAutoQuality = null;
    this.autoCooldownUntil = now + 8000;
    this.profFrameMarkers |= MARKER_QUALITY;
    this.pruneCachesForQuality(false);
    this.resize();
    this.onEffectiveQualityChange?.(this.effectiveQuality, isDowngrade);
    this.resetAutoQualityWindow(now, 2000);
  }

  private resetFpsStats(now: number): void {
    this.fpsWindowStart = now;
    this.fpsFrameCount = 0;
    this.fpsUpdateMsSum = 0;
    this.fpsRenderMsSum = 0;
    this.fpsCurrentBucketMaxMs = 0;
    this.fpsCurrentBucketCause = null;
    this.fpsLastActiveFrameTime = 0;
    this.fpsPeakBuckets.fill(0);
    for (let i = 0; i < this.fpsPeakCauseBuckets.length; i++) {
      this.fpsPeakCauseBuckets[i] = null;
    }
    this.fpsPeakBucketIdx = 0;
  }

  private pickPrimarySpikeCause(
    mask: number,
    updMs: number,
    renMs: number,
    wallDeltaMs: number
  ): string {
    if (mask & MARKER_NEBULA_CACHE) return 'rebuildNebulaCache';
    if (mask & MARKER_BG_CACHE) return 'ensureBgCache';
    if (mask & MARKER_BOSS_CACHE) return 'bossHullCache';
    if (mask & MARKER_SCENERY_CACHE) return 'sceneryCache';
    if (mask & MARKER_GLOW_SPRITE) return 'getGlowSprite';
    if (mask & MARKER_RESIZE) return 'resize';
    if (mask & MARKER_QUALITY) return 'qualityChange';
    if (mask & MARKER_DECODE_AUDIO) return 'decodeAudioData';
    if (mask & MARKER_IMAGE_LOAD) return 'imageLoad';
    if (mask & MARKER_AUDIO_FETCH) return 'audioFetch';
    const heavyJs = updMs >= 16 || renMs >= 16;
    if (mask & MARKER_REPAIR && (heavyJs || updMs >= 6)) return 'repair';
    if (mask & MARKER_DAMAGE && (heavyJs || updMs >= 6)) return 'damagePlayer';
    if (mask & MARKER_SPARK_PICKUP && (heavyJs || updMs >= 6)) return 'sparkPickup';
    if (heavyJs) {
      if (mask & MARKER_SPAWN_BOSS) return 'spawnBoss';
      if (mask & MARKER_WAVE) return 'waveChange';
      if (mask & MARKER_SPAWN_ENEMY) return 'spawnEnemy';
      if (mask & MARKER_EMIT_HUD) return 'emitHud';
    }
    if (renMs >= updMs && renMs >= 16) return 'render';
    if (updMs >= 16) return 'update';
    if (wallDeltaMs >= 33 && updMs + renMs < 12) return 'browserPause';
    if (wallDeltaMs >= 50) return 'GC/rafGap';
    return 'frame';
  }

  private formatSpikeMarkers(mask: number): string {
    if (mask === 0) return 'none';
    const parts: string[] = [];
    if (mask & MARKER_RESIZE) parts.push('resize');
    if (mask & MARKER_QUALITY) parts.push('qualityChange');
    if (mask & MARKER_WAVE) parts.push('waveChange');
    if (mask & MARKER_EMIT_HUD) parts.push('emitHud');
    if (mask & MARKER_SPAWN_ENEMY) parts.push('spawnEnemy');
    if (mask & MARKER_SPAWN_BOSS) parts.push('spawnBoss');
    if (mask & MARKER_BG_CACHE) parts.push('ensureBgCache');
    if (mask & MARKER_NEBULA_CACHE) parts.push('rebuildNebulaCache');
    if (mask & MARKER_GLOW_SPRITE) parts.push('getGlowSprite');
    if (mask & MARKER_BOSS_CACHE) parts.push('bossHullCache');
    if (mask & MARKER_SCENERY_CACHE) parts.push('sceneryCache');
    if (mask & MARKER_IMAGE_LOAD) parts.push('imageLoad');
    if (mask & MARKER_AUDIO_FETCH) parts.push('audioFetch');
    if (mask & MARKER_DECODE_AUDIO) parts.push('decodeAudioData');
    if (mask & MARKER_SPARK_PICKUP) parts.push('sparkPickup');
    if (mask & MARKER_DAMAGE) parts.push('damagePlayer');
    if (mask & MARKER_REPAIR) parts.push('repair');
    return parts.join('+');
  }

  public getDebugProfileEvents(): ReadonlyArray<{
    frame: number;
    events: string;
    updateMs: number;
    renderMs: number;
    nextRafDeltaMs: number;
    damageMs: number;
    sparkMs: number;
    repairMs: number;
    emitHudMs: number;
    emitHudCalls: number;
    emitHudSent: number;
  }> {
    return this.profEventHistory;
  }

  public getDebugSpikes(): ReadonlyArray<{
    frame: number;
    state: GameState;
    frameDeltaMs: number;
    updateMs: number;
    renderMs: number;
    cause: string;
    markers: string;
  }> {
    return this.profSpikeHistory;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.scheduleCutscenePreload();
    const nowInit = performance.now();
    this.lastTime = nowInit;
    this.fpsLimitLastRafMs = nowInit;
    this.fpsLimitAccumulatorMs = 0;
    this.resetFpsStats(nowInit);
    this.pendingAutoQuality = null;
    this.autoCooldownUntil = nowInit + 8000;
    this.resetAutoQualityWindow(nowInit, 2000);

    const tick = (now: number) => {
      try {
        if (typeof document !== 'undefined' && document.hidden) {
          if (this.benchmarkActive) {
            this.abortBenchmark('hidden');
            return;
          }
          if (this.isolationActive) {
            this.abortIsolationBenchmark('hidden');
            return;
          }
          if (this.diagnosticActive) {
            this.abortDiagnosticBenchmark('hidden');
            return;
          }
          this.lastTime = now;
          this.fpsLimitLastRafMs = now;
          this.fpsLimitAccumulatorMs = 0;
          this.fpsLastActiveFrameTime = 0;
          return;
        }
        const rafDeltaMs = this.fpsLimitLastRafMs > 0 ? Math.max(0, now - this.fpsLimitLastRafMs) : 0;
        this.fpsLimitLastRafMs = now;
        const limit = this.graphics.fpsLimit;
        if (limit > 0) {
          const targetInterval = 1000 / limit;
          // Accumulator pacing (no setTimeout): clamp long background pauses to avoid catch-up bursts
          this.fpsLimitAccumulatorMs += Math.min(rafDeltaMs, targetInterval * 2);
          if (this.fpsLimitAccumulatorMs < targetInterval - 1) {
            return;
          }
          // Preserve fractional remainder for steady long-term 30/60 Hz pacing
          this.fpsLimitAccumulatorMs =
            this.fpsLimitAccumulatorMs >= targetInterval * 2
              ? 0
              : Math.max(0, this.fpsLimitAccumulatorMs - targetInterval);
        } else {
          this.fpsLimitAccumulatorMs = 0;
        }
        const elapsedMs = now - this.lastTime;

        const frameWallDeltaMs =
          this.fpsLastActiveFrameTime > 0 ? now - this.fpsLastActiveFrameTime : 0;
        this.fpsLastActiveFrameTime = now;

        this.lastTime = now;
        const dt = Math.min(Math.max(elapsedMs / 1000, 0), 0.05);

        // Scene 0 of Diagnostic Mode: pure empty rAF loop (zero update, zero render, zero DOM work)
        if (
          this.diagnosticActive &&
          !this.diagnosticFinalizing &&
          BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex] === 'diag_empty_raf'
        ) {
          this.diagnosticElapsedSec += Math.min(Math.max(elapsedMs / 1000, 0), 0.1);
          if (this.benchmarkRecorder && frameWallDeltaMs > 0 && frameWallDeltaMs < 3000) {
            const emptyCause = this.pickPrimarySpikeCause(0, 0, 0, frameWallDeltaMs);
            this.benchmarkRecorder.recordFrame(
              frameWallDeltaMs,
              0,
              0,
              0,
              emptyCause,
              0,
              0,
              0,
              0
            );
          }
          const done = this.diagnosticElapsedSec >= BENCHMARK_DIAGNOSTIC_SCENE_SEC;
          if (now - this.diagnosticLastProgressEmitMs >= 500 || done) {
            this.diagnosticLastProgressEmitMs = now;
            this.diagnosticCallbacks?.onProgress?.({
              sceneIndex: this.diagnosticSceneIndex,
              sceneCount: BENCHMARK_DIAGNOSTIC_SCENES.length,
              scene: 'diag_empty_raf',
              quality: this.effectiveQuality,
              elapsedSec: Math.min(BENCHMARK_DIAGNOSTIC_SCENE_SEC, this.diagnosticElapsedSec),
              totalSec: BENCHMARK_DIAGNOSTIC_SCENE_SEC,
              hideHud: true,
              disableDamageFx: false,
            });
          }
          if (done) {
            this.finishCurrentDiagnosticScene();
          }
          return;
        }

        const profile = this.debugProfilingEnabled;
        const collectMetrics =
          profile ||
          this.graphics.showFps ||
          import.meta.env.DEV ||
          this.benchmarkActive ||
          this.isolationActive ||
          this.diagnosticActive;
        if (profile && this.profPendingMask !== 0) {
          const nextRafDeltaMs = now - this.profPendingStartNow;
          const m = this.profPendingMask;
          const events =
            (m & 1 ? 'damagePlayer' : '') +
            (m & 2 ? (m & 1 ? '+' : '') + 'sparkPickup' : '') +
            (m & 4 ? (m & 3 ? '+' : '') + 'repair' : '');
          const entry = {
            frame: this.profPendingSeq,
            events,
            updateMs: this.profPendingUpdateMs,
            renderMs: this.profPendingRenderMs,
            nextRafDeltaMs,
            damageMs: this.profPendingDamageMs,
            sparkMs: this.profPendingSparkMs,
            repairMs: this.profPendingRepairMs,
            emitHudMs: this.profPendingEmitHudMs,
            emitHudCalls: this.profPendingEmitHudCalls,
            emitHudSent: this.profPendingEmitHudSent,
          };
          this.profEventHistory.push(entry);
          if (this.profEventHistory.length > 64) {
            this.profEventHistory.shift();
          }
          if (import.meta.env.DEV) {
            console.log(
              `[Perf][Frame #${entry.frame}] events=${entry.events} | update=${entry.updateMs.toFixed(3)}ms render=${entry.renderMs.toFixed(3)}ms nextRafDelta=${entry.nextRafDeltaMs.toFixed(2)}ms | damage=${entry.damageMs.toFixed(3)}ms spark=${entry.sparkMs.toFixed(3)}ms repair=${entry.repairMs.toFixed(3)}ms emitHud=${entry.emitHudMs.toFixed(3)}ms (${entry.emitHudSent}/${entry.emitHudCalls})`
            );
          }
          this.profPendingMask = 0;
        }

        this.profFrameSeq += 1;
        this.profFrameMarkers = this.profAsyncMarkers;
        this.profAsyncMarkers = 0;
        if (profile) {
          this.profEventMask = 0;
          this.profDamageMs = 0;
          this.profSparkMs = 0;
          this.profRepairMs = 0;
          this.profEmitHudCalls = 0;
          this.profEmitHudSent = 0;
          this.profEmitHudMs = 0;
        }

        const t0 = collectMetrics ? performance.now() : 0;
        try {
          this.update(dt);
        } catch (err) {
          if (now - this.lastLoopErrorLogAt >= 2000) {
            this.lastLoopErrorLogAt = now;
            console.error('[SolarisEngine] update error:', err);
          }
        }
        const t1 = collectMetrics ? performance.now() : 0;
        try {
          this.render();
        } catch (err) {
          if (now - this.lastLoopErrorLogAt >= 2000) {
            this.lastLoopErrorLogAt = now;
            console.error('[SolarisEngine] render error:', err);
          }
        }
        const t2 = collectMetrics ? performance.now() : 0;
        if (collectMetrics) {
          const updMs = t1 - t0;
          const renMs = t2 - t1;
          const execMs = t2 - t0;
          const worstFrameMs =
            frameWallDeltaMs > 0 && frameWallDeltaMs < 3000
              ? Math.max(frameWallDeltaMs, execMs)
              : execMs;
          const primaryCause = this.pickPrimarySpikeCause(
            this.profFrameMarkers,
            updMs,
            renMs,
            frameWallDeltaMs
          );

          if (this.benchmarkActive && this.benchmarkRecorder) {
            const benchDeltaMs =
              frameWallDeltaMs > 0 && frameWallDeltaMs < 3000
                ? Math.max(frameWallDeltaMs, execMs)
                : Math.max(elapsedMs, execMs);
            if (this.benchmarkElapsedSec >= BENCHMARK_WARMUP_SEC) {
              const phaseCode: BenchmarkPhaseCode =
                this.benchmarkElapsedSec < BENCHMARK_COMMON_END_SEC
                  ? 0
                  : this.benchmarkElapsedSec < BENCHMARK_MINIBOSS_END_SEC
                    ? 1
                    : 2;
              const benchBossCode = this.benchmarkActiveBossKind
                ? BENCHMARK_BOSS_TO_CODE[this.benchmarkActiveBossKind]
                : 0;
              this.benchmarkRecorder.recordFrame(
                benchDeltaMs,
                updMs,
                renMs,
                phaseCode,
                primaryCause,
                this.bullets.length,
                this.enemies.length,
                this.activeParticleCount,
                this.sparks.length,
                benchBossCode
              );
            }

            if (
              now - this.benchmarkLastProgressEmitMs >= 500 ||
              this.benchmarkPendingFinish
            ) {
              this.benchmarkLastProgressEmitMs = now;
              const phaseId =
                this.benchmarkElapsedSec < BENCHMARK_WARMUP_SEC
                  ? 'warmup'
                  : this.benchmarkElapsedSec < BENCHMARK_COMMON_END_SEC
                    ? 'common'
                    : this.benchmarkElapsedSec < BENCHMARK_MINIBOSS_END_SEC
                      ? 'miniboss'
                      : 'boss';
              this.benchmarkCallbacks?.onProgress?.({
                passIndex: this.benchmarkPassIndex,
                passCount: this.benchmarkQualities.length,
                quality: this.effectiveQuality,
                elapsedSec: Math.min(BENCHMARK_TOTAL_SEC, this.benchmarkElapsedSec),
                totalSec: BENCHMARK_TOTAL_SEC,
                inWarmup: this.benchmarkElapsedSec < BENCHMARK_WARMUP_SEC,
                phase: phaseId,
                shipId: this.activeShipId,
                bossKind: this.benchmarkActiveBossKind,
              });
            }

            if (this.benchmarkPendingFinish) {
              this.benchmarkPendingFinish = false;
              this.finishCurrentBenchmarkPass();
            }
          } else if (this.isolationActive && this.benchmarkRecorder) {
            const isoDeltaMs =
              frameWallDeltaMs > 0 && frameWallDeltaMs < 3000
                ? Math.max(frameWallDeltaMs, execMs)
                : Math.max(elapsedMs, execMs);
            this.benchmarkRecorder.recordFrame(
              isoDeltaMs,
              updMs,
              renMs,
              0,
              primaryCause,
              this.bullets.length,
              this.enemies.length,
              this.activeParticleCount,
              this.sparks.length
            );

            if (
              now - this.isolationLastProgressEmitMs >= 500 ||
              this.isolationPendingFinish
            ) {
              this.isolationLastProgressEmitMs = now;
              this.isolationCallbacks?.onProgress?.({
                sceneIndex: this.isolationSceneIndex,
                sceneCount: BENCHMARK_ISOLATION_SCENES.length,
                scene: BENCHMARK_ISOLATION_SCENES[this.isolationSceneIndex],
                quality: this.effectiveQuality,
                elapsedSec: Math.min(
                  BENCHMARK_ISOLATION_SCENE_SEC,
                  this.isolationElapsedSec
                ),
                totalSec: BENCHMARK_ISOLATION_SCENE_SEC,
              });
            }

            if (this.isolationPendingFinish) {
              this.isolationPendingFinish = false;
              this.finishCurrentIsolationScene();
            }
          } else if (
            this.diagnosticActive &&
            !this.diagnosticFinalizing &&
            this.benchmarkRecorder
          ) {
            const diagDeltaMs =
              frameWallDeltaMs > 0 && frameWallDeltaMs < 3000
                ? Math.max(frameWallDeltaMs, execMs)
                : Math.max(elapsedMs, execMs);
            const diagScene = BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex];
            this.benchmarkRecorder.recordFrame(
              diagDeltaMs,
              updMs,
              renMs,
              0,
              primaryCause,
              this.bullets.length,
              this.enemies.length,
              this.activeParticleCount,
              this.sparks.length
            );

            if (
              now - this.diagnosticLastProgressEmitMs >= 500 ||
              this.diagnosticPendingFinish
            ) {
              this.diagnosticLastProgressEmitMs = now;
              this.diagnosticCallbacks?.onProgress?.({
                sceneIndex: this.diagnosticSceneIndex,
                sceneCount: BENCHMARK_DIAGNOSTIC_SCENES.length,
                scene: diagScene,
                quality: this.effectiveQuality,
                elapsedSec: Math.min(
                  BENCHMARK_DIAGNOSTIC_SCENE_SEC,
                  this.diagnosticElapsedSec
                ),
                totalSec: BENCHMARK_DIAGNOSTIC_SCENE_SEC,
                hideHud: this.isDiagnosticHideHud(),
                disableDamageFx: this.isDiagnosticDisableDamageFx(),
              });
            }

            if (this.diagnosticPendingFinish) {
              this.diagnosticPendingFinish = false;
              this.finishCurrentDiagnosticScene();
            }
          }

          if (worstFrameMs > this.fpsCurrentBucketMaxMs) {
            this.fpsCurrentBucketMaxMs = worstFrameMs;
            this.fpsCurrentBucketCause = primaryCause;
          }

          if (profile) {
            this.fpsUpdateMsSum += updMs;
            this.fpsRenderMsSum += renMs;
            if (this.profEventMask !== 0) {
              this.profPendingMask = this.profEventMask;
              this.profPendingSeq = this.profFrameSeq;
              this.profPendingStartNow = now;
              this.profPendingUpdateMs = updMs;
              this.profPendingRenderMs = renMs;
              this.profPendingDamageMs = this.profDamageMs;
              this.profPendingSparkMs = this.profSparkMs;
              this.profPendingRepairMs = this.profRepairMs;
              this.profPendingEmitHudMs = this.profEmitHudMs;
              this.profPendingEmitHudCalls = this.profEmitHudCalls;
              this.profPendingEmitHudSent = this.profEmitHudSent;
            }
          }

          if ((profile || import.meta.env.DEV) && worstFrameMs > 50) {
            const markers = this.formatSpikeMarkers(this.profFrameMarkers);
            this.profSpikeHistory.push({
              frame: this.profFrameSeq,
              state: this.state,
              frameDeltaMs: frameWallDeltaMs,
              updateMs: updMs,
              renderMs: renMs,
              cause: primaryCause,
              markers,
            });
            if (this.profSpikeHistory.length > 64) {
              this.profSpikeHistory.shift();
            }
            if (import.meta.env.DEV && profile) {
              console.log(
                `[Perf][Spike >50ms #${this.profFrameSeq}] state=${this.state} delta=${frameWallDeltaMs.toFixed(1)}ms upd=${updMs.toFixed(2)}ms ren=${renMs.toFixed(2)}ms cause=${primaryCause} markers=${markers}`
              );
            }
          }
        }

        this.fpsFrameCount += 1;
        const windowElapsedMs = now - this.fpsWindowStart;
        if (windowElapsedMs >= 500) {
          this.fpsPeakBuckets[this.fpsPeakBucketIdx] = this.fpsCurrentBucketMaxMs;
          this.fpsPeakCauseBuckets[this.fpsPeakBucketIdx] = this.fpsCurrentBucketCause;
          this.fpsPeakBucketIdx = (this.fpsPeakBucketIdx + 1) % 6;
          this.fpsCurrentBucketMaxMs = 0;
          this.fpsCurrentBucketCause = null;

          if (
            (this.graphics.showFps || this.debugProfilingEnabled) &&
            this.onFpsSample &&
            this.fpsFrameCount > 0
          ) {
            let maxPeakMs = 0;
            let maxPeakCause: string | null = null;
            for (let b = 0; b < 6; b++) {
              if (this.fpsPeakBuckets[b] > maxPeakMs) {
                maxPeakMs = this.fpsPeakBuckets[b];
                maxPeakCause = this.fpsPeakCauseBuckets[b];
              }
            }
            const fps = Math.round((this.fpsFrameCount * 1000) / windowElapsedMs);
            const frameMs = Math.round((windowElapsedMs / this.fpsFrameCount) * 10) / 10;
            const peakFrameMs = Math.round(maxPeakMs * 10) / 10;
            const updateMs = Math.round((this.fpsUpdateMsSum / this.fpsFrameCount) * 100) / 100;
            const renderMs = Math.round((this.fpsRenderMsSum / this.fpsFrameCount) * 100) / 100;
            this.onFpsSample({
              fps,
              frameMs,
              peakFrameMs,
              peakCause: peakFrameMs >= 30 ? maxPeakCause : null,
              updateMs,
              renderMs,
              effectiveQuality: this.effectiveQuality,
            });
          }
          this.fpsWindowStart = now;
          this.fpsFrameCount = 0;
          this.fpsUpdateMsSum = 0;
          this.fpsRenderMsSum = 0;
        }

        // Automatic quality scaler (rolling ~3s p95 frame-time window with hysteresis):
        // - Step down (high->medium->low) when p95 > 33ms sustained for 3s
        // - Step up (low->medium->high) when p95 < 20ms sustained for 10s
        // - Minimum 8s cooldown between switches; queued & applied ONLY at wave transition
        // - Never measures or switches during boss fight, upgrade modal, or pause
        const isHidden = typeof document !== 'undefined' && document.hidden;
        const isBossWaveActive = this.wave % 5 === 0;
        if (
          this.isAutomatedTest() ||
          this.graphics.quality !== 'auto' ||
          this.state !== 'PLAYING' ||
          isBossWaveActive ||
          isHidden ||
          now < this.autoWarmupUntil
        ) {
          this.autoSlowSinceMs = 0;
          this.autoFastSinceMs = 0;
        } else {
          if (frameWallDeltaMs > 0 && frameWallDeltaMs < 250) {
            const cap = this.autoFrameTimes.length;
            this.autoFrameTimes[this.autoFrameWriteIdx] = frameWallDeltaMs;
            this.autoFrameTimestamps[this.autoFrameWriteIdx] = now;
            this.autoFrameWriteIdx = (this.autoFrameWriteIdx + 1) % cap;
            this.autoFrameTotal += 1;
            this.autoFrameCount += 1;
          }
          if (now - this.autoLastEvalAt >= 500) {
            this.autoLastEvalAt = now;
            const p95 = this.computeAutoQualityP95(now);
            if (p95 > 33 && this.effectiveQuality !== 'low') {
              this.autoFastSinceMs = 0;
              if (this.autoSlowSinceMs === 0) {
                this.autoSlowSinceMs = now;
              } else if (now - this.autoSlowSinceMs >= 3000 && now >= this.autoCooldownUntil) {
                this.pendingAutoQuality = this.effectiveQuality === 'high' ? 'medium' : 'low';
                this.autoSlowSinceMs = now;
              }
            } else if (p95 > 0 && p95 < 20 && this.effectiveQuality !== 'high') {
              this.autoSlowSinceMs = 0;
              if (this.autoFastSinceMs === 0) {
                this.autoFastSinceMs = now;
              } else if (now - this.autoFastSinceMs >= 10000 && now >= this.autoCooldownUntil) {
                this.pendingAutoQuality = this.effectiveQuality === 'low' ? 'medium' : 'high';
                this.autoFastSinceMs = now;
              }
            } else if (p95 > 0) {
              this.autoSlowSinceMs = 0;
              this.autoFastSinceMs = 0;
              if (this.pendingAutoQuality !== null) {
                this.pendingAutoQuality = null;
              }
            }
          }
        }
      } finally {
        if (this.rafId !== null) {
          this.rafId = requestAnimationFrame(tick);
        }
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearActiveBossSprite();
    if (this.benchmarkActive) {
      this.cleanupBenchmarkState();
    }
    if (this.isolationActive) {
      this.cleanupIsolationState();
    }
    if (this.diagnosticActive) {
      this.cleanupDiagnosticState();
    }
    if (this.cutsceneIdleHandle !== null) {
      const cancelIdle = (
        window as Window & { cancelIdleCallback?: (id: number) => void }
      ).cancelIdleCallback;
      if (typeof cancelIdle === 'function') {
        try {
          cancelIdle(this.cutsceneIdleHandle);
        } catch {
          clearTimeout(this.cutsceneIdleHandle);
        }
      } else {
        clearTimeout(this.cutsceneIdleHandle);
      }
      this.cutsceneIdleHandle = null;
    }
    this.cancelSkinWarmQueue();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.shakeTransformActive) {
      const shakeTarget = this.canvas.parentElement ?? this.canvas;
      shakeTarget.style.transform = '';
      this.shakeTransformActive = false;
    }
    this.unbindEvents();
  }

  public startBenchmark(options: {
    qualities: EffectiveQuality[];
    onProgress?: (progress: BenchmarkProgress) => void;
    onComplete?: (results: BenchmarkPassResult[]) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  }): void {
    if (this.destroyed) return;
    if (this.benchmarkActive) {
      this.cleanupBenchmarkState();
    }
    if (this.isolationActive) {
      this.cleanupIsolationState();
    }
    this.audio.setMusicPaused(false);
    this.audio.setMusicUpgradeLow(false);
    this.audio.stopMenuMusic(0.6, true);
    this.audio.unlock();
    this.audio.warmUp(true);
    this.audio.preloadMusic('battle');
    this.audio.stopCutsceneAudio();
    this.audio.stopPauseHum();
    this.audio.stopWarningVoice();
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;
    this.tutorialActive = false;

    this.benchmarkSavedHighScore = this.highScore;
    this.benchmarkSavedGraphics = { ...this.graphics };
    this.benchmarkSavedEffectiveQuality = this.effectiveQuality;
    this.benchmarkQualities =
      options.qualities.length > 0 ? [...options.qualities] : [this.effectiveQuality];
    this.benchmarkPassIndex = 0;
    this.benchmarkResults = [];
    this.benchmarkCallbacks = {
      onProgress: options.onProgress,
      onComplete: options.onComplete,
      onAborted: options.onAborted,
    };
    this.benchmarkRecorder ??= new BenchmarkRecorder();
    this.benchmarkActive = true;
    this.startBenchmarkPass(0);
  }

  public startIsolationBenchmark(options: {
    quality?: EffectiveQuality;
    onProgress?: (progress: IsolationProgress) => void;
    onComplete?: (report: IsolationBenchmarkReport) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  }): void {
    if (this.destroyed) return;
    if (this.benchmarkActive) {
      this.cleanupBenchmarkState();
    }
    if (this.isolationActive) {
      this.cleanupIsolationState();
    }
    if (this.diagnosticActive) {
      this.cleanupDiagnosticState();
    }
    this.audio.stopMusic(0.2, true);
    this.audio.unlock();
    this.audio.warmUp(true);
    this.audio.stopCutsceneAudio();
    this.audio.stopPauseHum();
    this.audio.stopWarningVoice();
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;
    this.tutorialActive = false;

    this.isolationSavedHighScore = this.highScore;
    this.isolationSavedGraphics = { ...this.graphics };
    this.isolationSavedEffectiveQuality = this.effectiveQuality;

    const targetQuality = options.quality ?? this.effectiveQuality;
    this.graphics = { ...this.graphics, quality: targetQuality };
    this.effectiveQuality = targetQuality;
    this.pendingAutoQuality = null;
    this.resize();
    this.onEffectiveQualityChange?.(this.effectiveQuality, false);

    this.isolationSceneIndex = 0;
    this.isolationResults = [];
    this.isolationCallbacks = {
      onProgress: options.onProgress,
      onComplete: options.onComplete,
      onAborted: options.onAborted,
    };
    this.benchmarkRecorder ??= new BenchmarkRecorder();
    this.isolationActive = true;
    this.startIsolationScene(0);
  }

  public startDiagnosticBenchmark(options: {
    quality?: EffectiveQuality;
    onProgress?: (progress: DiagnosticProgress) => void;
    onComplete?: (report: DiagnosticBenchmarkReport) => void;
    onAborted?: (reason: 'cancelled' | 'hidden') => void;
  }): void {
    if (this.destroyed) return;
    if (this.benchmarkActive) {
      this.cleanupBenchmarkState();
    }
    if (this.isolationActive) {
      this.cleanupIsolationState();
    }
    if (this.diagnosticActive) {
      this.cleanupDiagnosticState();
    }
    this.audio.stopMusic(0.2, true);
    this.audio.unlock();
    this.audio.warmUp(true);
    this.audio.stopCutsceneAudio();
    this.audio.stopPauseHum();
    this.audio.stopWarningVoice();
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;
    this.tutorialActive = false;

    this.diagnosticSavedHighScore = this.highScore;
    this.diagnosticSavedGraphics = { ...this.graphics };
    this.diagnosticSavedEffectiveQuality = this.effectiveQuality;

    const targetQuality = options.quality ?? this.effectiveQuality;
    this.graphics = { ...this.graphics, quality: targetQuality };
    this.effectiveQuality = targetQuality;
    this.pendingAutoQuality = null;
    this.resize();
    this.onEffectiveQualityChange?.(this.effectiveQuality, false);

    this.diagnosticSceneIndex = 0;
    this.diagnosticResults = [];
    this.diagnosticFinalizing = false;
    this.diagnosticCallbacks = {
      onProgress: options.onProgress,
      onComplete: options.onComplete,
      onAborted: options.onAborted,
    };
    this.benchmarkRecorder ??= new BenchmarkRecorder();
    this.diagnosticActive = true;
    this.startDiagnosticScene(0);
  }

  public cancelBenchmark(): void {
    if (this.benchmarkActive) {
      this.abortBenchmark('cancelled');
    }
    if (this.isolationActive) {
      this.abortIsolationBenchmark('cancelled');
    }
    if (this.diagnosticActive) {
      this.abortDiagnosticBenchmark('cancelled');
    }
  }

  private startBenchmarkPass(passIdx: number): void {
    const targetQuality = this.benchmarkQualities[passIdx];
    this.graphics = { ...this.graphics, quality: targetQuality };
    this.effectiveQuality = targetQuality;
    this.pendingAutoQuality = null;
    this.resize();
    this.onEffectiveQualityChange?.(this.effectiveQuality, false);

    // Deterministic PRNG seeded identically on every benchmark pass
    this.randFn = mulberry32(BENCHMARK_SEED);
    this.benchmarkRecorder?.reset();

    this.activeShipId = DEFAULT_SHIP_ID;
    this.activeSkinId = DEFAULT_SKIN_ID;
    this.bastilhaWaveShieldReady = false;
    this.resetRunUpgrades();
    this.score = 0;
    this.newRecord = false;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.wave = 8;
    this.kills = 0;
    this.arenaZoom = 1;
    this.hitstopTimer = 0;
    this.resetTimeScale();
    this.shakeIntensity = 0;
    this.phaseShakeTimer = 0;
    this.damageFlashTimer = 0;
    this.repairAnimTimer = 0;
    this.repairMoteAccum = 0;
    this.hullHealProgress = 0;

    this.playerDying = false;
    this.playerDetonated = false;
    this.playerDeathTimer = 0;
    this.playerVentAccum = 0;
    this.playerSubBlastIndex = 0;

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 0.5;
    this.player.fireTimer = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.dashBufferTimer = 0;
    this.player.overdriveCharge = 0;
    this.player.overdriveTimer = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.recoil = 0;

    this.clearAllInputs();
    this.releaseAllEntities();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;

    this.generateCombatScenery();
    this.pruneCachesForQuality(true);
    this.warmActiveQualityCaches();

    this.state = 'PLAYING';
    this.benchmarkElapsedSec = 0;
    this.benchmarkPhaseStage = 0;
    this.benchmarkSubStage = -1;
    this.benchmarkActiveBossKind = null;
    this.benchmarkPendingFinish = false;
    this.benchmarkDashTimer = 3.2;
    this.benchmarkEscortTimer = 0;
    this.prepareWave(8);
    this.spawnTimer = 0.05;

    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.benchmarkLastProgressEmitMs = now;
    this.resetAutoQualityWindow(now, 2000);
    this.emitHud();

    this.benchmarkCallbacks?.onProgress?.({
      passIndex: passIdx,
      passCount: this.benchmarkQualities.length,
      quality: targetQuality,
      elapsedSec: 0,
      totalSec: BENCHMARK_TOTAL_SEC,
      inWarmup: true,
      phase: 'warmup',
      shipId: this.activeShipId,
      bossKind: null,
    });
  }

  private finishCurrentBenchmarkPass(): void {
    if (!this.benchmarkActive || !this.benchmarkRecorder) return;
    this.benchmarkRecorder.heapEndBytes = readJsHeapUsedBytes();
    const meta = collectDeviceMetadata(
      this.effectiveQuality,
      this.graphics.fpsLimit,
      this.canvas.width,
      this.canvas.height
    );
    const result = this.benchmarkRecorder.finalize(meta);
    this.benchmarkResults.push(result);

    if (this.benchmarkPassIndex + 1 < this.benchmarkQualities.length) {
      this.benchmarkPassIndex += 1;
      this.startBenchmarkPass(this.benchmarkPassIndex);
      return;
    }

    const finalResults = this.benchmarkResults.slice();
    const onComplete = this.benchmarkCallbacks?.onComplete;
    this.cleanupBenchmarkState();
    this.returnToTitle();
    onComplete?.(finalResults);
  }

  private abortBenchmark(reason: 'cancelled' | 'hidden'): void {
    if (!this.benchmarkActive) return;
    const onAborted = this.benchmarkCallbacks?.onAborted;
    this.cleanupBenchmarkState();
    this.returnToTitle();
    onAborted?.(reason);
  }

  private cleanupBenchmarkState(): void {
    this.benchmarkActive = false;
    this.benchmarkPendingFinish = false;
    this.randFn = Math.random;
    this.highScore = this.benchmarkSavedHighScore;
    if (this.benchmarkSavedGraphics) {
      this.graphics = { ...this.benchmarkSavedGraphics };
      this.effectiveQuality = this.benchmarkSavedEffectiveQuality;
      this.resize();
      this.onEffectiveQualityChange?.(this.effectiveQuality, false);
    }
    this.benchmarkSavedGraphics = null;
    this.benchmarkCallbacks = null;
    this.benchmarkQualities = [];
    this.benchmarkResults = [];
    this.activeShipId = this.hangarData.selectedShip;
    this.activeSkinId = this.hangarData.selectedSkin;
    this.pruneCachesForQuality(true);
  }

  private startIsolationScene(sceneIdx: number): void {
    const scene = BENCHMARK_ISOLATION_SCENES[sceneIdx];
    this.isolationSceneIndex = sceneIdx;
    this.randFn = mulberry32(BENCHMARK_SEED + sceneIdx * 997);
    this.benchmarkRecorder?.reset();

    this.activeShipId = DEFAULT_SHIP_ID;
    this.activeSkinId = DEFAULT_SKIN_ID;
    this.bastilhaWaveShieldReady = false;
    this.resetRunUpgrades();
    this.score = 0;
    this.newRecord = false;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.wave = 8;
    this.kills = 0;
    this.arenaZoom = this.getTargetArenaZoom();
    this.hitstopTimer = 0;
    this.resetTimeScale();
    this.shakeIntensity = 0;
    this.phaseShakeTimer = 0;
    this.damageFlashTimer = 0;
    this.repairAnimTimer = 0;
    this.repairMoteAccum = 0;
    this.hullHealProgress = 0;
    this.bossDeathTimer = 0;
    this.pendingBossClear = false;
    this.waveBanner = null;
    this.waveBannerTimer = 0;

    this.playerDying = false;
    this.playerDetonated = false;
    this.playerDeathTimer = 0;

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 2;
    this.player.fireTimer = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.dashBufferTimer = 0;
    this.player.overdriveCharge = 0;
    this.player.overdriveTimer = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.recoil = 0;

    this.clearAllInputs();
    this.releaseAllEntities();
    this.waveSpawnQueue.length = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;
    this.activeParticleCount = 0;

    this.generateCombatScenery();
    this.warmActiveQualityCaches();

    if (scene === 'bg_player_20' || scene === 'bg_player_56') {
      const targetEnemies = scene === 'bg_player_56' ? 56 : 20;
      this.spawnIsolationEnemiesUpTo(targetEnemies);
    }
    if (scene === 'bg_player_56') {
      this.saturateIsolationParticles();
    }

    this.state = 'PLAYING';
    this.isolationElapsedSec = 0;
    this.isolationPendingFinish = false;

    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.isolationLastProgressEmitMs = now;
    this.resetAutoQualityWindow(now, 2000);
    this.emitHud();

    this.isolationCallbacks?.onProgress?.({
      sceneIndex: sceneIdx,
      sceneCount: BENCHMARK_ISOLATION_SCENES.length,
      scene,
      quality: this.effectiveQuality,
      elapsedSec: 0,
      totalSec: BENCHMARK_ISOLATION_SCENE_SEC,
    });
  }

  private spawnIsolationEnemiesUpTo(targetCount: number): void {
    const zoom = Math.max(0.55, this.arenaZoom);
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const halfW = (this.width * 0.5) / zoom;
    const halfH = (this.height * 0.5) / zoom;
    const padX = Math.max(36, halfW * 0.85);
    const padY = Math.max(36, halfH * 0.85);

    while (this.enemies.length < targetCount && this.enemies.length < ENEMY_POOL_SIZE) {
      let sx = cx;
      let sy = cy;
      for (let attempt = 0; attempt < 6; attempt++) {
        sx = cx + (this.rand() * 2 - 1) * padX;
        sy = cy + (this.rand() * 2 - 1) * padY;
        const dx = sx - this.player.x;
        const dy = sy - this.player.y;
        if (dx * dx + dy * dy >= 110 * 110) break;
      }
      this.spawnEnemy(this.pickBenchmarkEnemyType(), sx, sy);
    }
  }

  private saturateIsolationParticles(): void {
    const cap = this.getMaxActiveParticles();
    const target = Math.max(0, cap - 8);
    if (this.activeParticleCount >= target) return;

    const zoom = Math.max(0.55, this.arenaZoom);
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const halfW = (this.width * 0.5) / zoom;
    const halfH = (this.height * 0.5) / zoom;
    const colors = [PALETTE.coralBright, PALETTE.brass, PALETTE.teal, PALETTE.ivory];

    const missing = Math.min(32, target - this.activeParticleCount);
    for (let i = 0; i < missing; i++) {
      const ang = this.rand() * Math.PI * 2;
      const spd = 40 + this.rand() * 140;
      const px = cx + (this.rand() * 2 - 1) * halfW * 0.9;
      const py = cy + (this.rand() * 2 - 1) * halfH * 0.9;
      this.spawnParticle(
        px,
        py,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        2.4 + this.rand() * 2.2,
        0.45 + this.rand() * 0.35,
        colors[i % colors.length],
        0.95,
        i % 3 === 0 ? 'star' : 'spark',
        0,
        ang,
        0,
        true
      );
    }
  }

  private finishCurrentIsolationScene(): void {
    if (!this.isolationActive || !this.benchmarkRecorder) return;
    const meta = collectDeviceMetadata(
      this.effectiveQuality,
      this.graphics.fpsLimit,
      this.canvas.width,
      this.canvas.height
    );
    const pass = this.benchmarkRecorder.finalize(meta);
    const scene = BENCHMARK_ISOLATION_SCENES[this.isolationSceneIndex];
    this.isolationResults.push({
      scene,
      sampleCount: pass.sampleCount,
      avgFps: pass.avgFps,
      low1Fps: pass.low1Fps,
      p95Ms: pass.p95Ms,
      worstFrameMs: pass.worstFrameMs,
      worstFrameCause: pass.worstFrameCause,
      avgUpdateMs: pass.avgUpdateMs,
      avgRenderMs: pass.avgRenderMs,
    });

    if (this.isolationSceneIndex + 1 < BENCHMARK_ISOLATION_SCENES.length) {
      this.startIsolationScene(this.isolationSceneIndex + 1);
      return;
    }

    const report: IsolationBenchmarkReport = {
      id: `iso_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestampIso: new Date().toISOString(),
      appVersion: getAppVersion(),
      quality: this.effectiveQuality,
      fpsLimit: this.graphics.fpsLimit,
      canvasWidth: this.canvas.width,
      canvasHeight: this.canvas.height,
      meta,
      scenes: this.isolationResults.slice(),
    };
    const onComplete = this.isolationCallbacks?.onComplete;
    this.cleanupIsolationState();
    this.returnToTitle();
    onComplete?.(report);
  }

  private abortIsolationBenchmark(reason: 'cancelled' | 'hidden'): void {
    if (!this.isolationActive) return;
    const onAborted = this.isolationCallbacks?.onAborted;
    this.cleanupIsolationState();
    this.returnToTitle();
    onAborted?.(reason);
  }

  private cleanupIsolationState(): void {
    this.isolationActive = false;
    this.isolationPendingFinish = false;
    this.randFn = Math.random;
    this.highScore = this.isolationSavedHighScore;
    if (this.isolationSavedGraphics) {
      this.graphics = { ...this.isolationSavedGraphics };
      this.effectiveQuality = this.isolationSavedEffectiveQuality;
      this.resize();
      this.onEffectiveQualityChange?.(this.effectiveQuality, false);
    }
    this.isolationSavedGraphics = null;
    this.isolationCallbacks = null;
    this.isolationResults = [];
  }

  private updateIsolationDirector(dt: number): void {
    if (!this.isolationActive) return;
    this.isolationElapsedSec += dt;
    this.player.invulnTimer = 2;
    this.player.hp = this.player.maxHp;

    const scene = BENCHMARK_ISOLATION_SCENES[this.isolationSceneIndex];
    if (scene === 'bg_player_20') {
      this.spawnIsolationEnemiesUpTo(20);
    } else if (scene === 'bg_player_56') {
      this.spawnIsolationEnemiesUpTo(56);
      this.saturateIsolationParticles();
    }

    if (this.isolationElapsedSec >= BENCHMARK_ISOLATION_SCENE_SEC) {
      this.isolationPendingFinish = true;
    }
  }

  private isDiagnosticHideHud(): boolean {
    if (!this.diagnosticActive) return false;
    const scene = BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex];
    return (
      scene === 'diag_empty_raf' ||
      scene === 'diag_clear_no_hud' ||
      scene === 'diag_bg_no_hud' ||
      scene === 'diag_bg_no_desync'
    );
  }

  private isDiagnosticDisableDamageFx(): boolean {
    return (
      this.diagnosticActive &&
      BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex] === 'diag_c_no_damage_fx'
    );
  }

  private swapToNoDesyncCanvas(): void {
    if (this.diagOriginalCanvas) return;
    const oldCanvas = this.canvas;
    const oldCtx = this.ctx;
    const nextCanvas = document.createElement('canvas');
    nextCanvas.className = oldCanvas.className;
    this.detachCanvasPointerListeners(oldCanvas);
    const parent = oldCanvas.parentElement;
    if (parent) {
      parent.replaceChild(nextCanvas, oldCanvas);
    }
    const nextCtx =
      nextCanvas.getContext('2d', { alpha: false, desynchronized: false }) ??
      nextCanvas.getContext('2d', { alpha: false });
    if (!nextCtx) {
      if (parent) {
        parent.replaceChild(oldCanvas, nextCanvas);
      }
      this.attachCanvasPointerListeners(oldCanvas);
      return;
    }
    this.diagOriginalCanvas = oldCanvas;
    this.diagOriginalCtx = oldCtx;
    this.canvas = nextCanvas;
    this.ctx = nextCtx;
    this.attachCanvasPointerListeners(this.canvas);
    this.resize();
  }

  private restoreOriginalDesyncCanvas(): void {
    if (!this.diagOriginalCanvas || !this.diagOriginalCtx) return;
    const tempCanvas = this.canvas;
    this.detachCanvasPointerListeners(tempCanvas);
    const parent = tempCanvas.parentElement;
    if (parent) {
      parent.replaceChild(this.diagOriginalCanvas, tempCanvas);
    }
    this.canvas = this.diagOriginalCanvas;
    this.ctx = this.diagOriginalCtx;
    this.diagOriginalCanvas = null;
    this.diagOriginalCtx = null;
    this.attachCanvasPointerListeners(this.canvas);
    this.resize();
  }

  private startDiagnosticScene(sceneIdx: number): void {
    const scene = BENCHMARK_DIAGNOSTIC_SCENES[sceneIdx];
    this.diagnosticSceneIndex = sceneIdx;
    this.randFn = mulberry32(BENCHMARK_SEED + 31337 + sceneIdx * 997);
    this.benchmarkRecorder?.reset();

    if (scene === 'diag_bg_no_desync') {
      this.swapToNoDesyncCanvas();
    } else {
      this.restoreOriginalDesyncCanvas();
    }

    if (scene === 'diag_c_muted') {
      this.audio.setTemporaryMuted(true);
    } else {
      this.audio.setTemporaryMuted(false);
    }

    this.activeShipId = DEFAULT_SHIP_ID;
    this.activeSkinId = DEFAULT_SKIN_ID;
    this.bastilhaWaveShieldReady = false;
    this.resetRunUpgrades();
    this.score = 0;
    this.newRecord = false;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.wave = 8;
    this.kills = 0;
    this.arenaZoom = this.getTargetArenaZoom();
    this.hitstopTimer = 0;
    this.resetTimeScale();
    this.shakeIntensity = 0;
    this.phaseShakeTimer = 0;
    this.damageFlashTimer = 0;
    this.repairAnimTimer = 0;
    this.repairMoteAccum = 0;
    this.hullHealProgress = 0;
    this.bossDeathTimer = 0;
    this.pendingBossClear = false;
    this.waveBanner = null;
    this.waveBannerTimer = 0;

    this.playerDying = false;
    this.playerDetonated = false;
    this.playerDeathTimer = 0;

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 2;
    this.player.fireTimer = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.dashBufferTimer = 0;
    this.player.overdriveCharge = 0;
    this.player.overdriveTimer = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.recoil = 0;

    this.clearAllInputs();
    this.releaseAllEntities();
    this.waveSpawnQueue.length = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;
    this.activeParticleCount = 0;

    if (scene !== 'diag_empty_raf' && scene !== 'diag_clear_no_hud') {
      this.generateCombatScenery();
      this.warmActiveQualityCaches();
    }

    if (scene === 'diag_c_no_damage_fx' || scene === 'diag_c_muted') {
      this.spawnIsolationEnemiesUpTo(20);
    }

    this.state = 'PLAYING';
    this.diagnosticElapsedSec = 0;
    this.diagnosticPendingFinish = false;

    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.diagnosticLastProgressEmitMs = now;
    this.resetAutoQualityWindow(now, 2000);
    this.emitHud();

    this.diagnosticCallbacks?.onProgress?.({
      sceneIndex: sceneIdx,
      sceneCount: BENCHMARK_DIAGNOSTIC_SCENES.length,
      scene,
      quality: this.effectiveQuality,
      elapsedSec: 0,
      totalSec: BENCHMARK_DIAGNOSTIC_SCENE_SEC,
      hideHud: this.isDiagnosticHideHud(),
      disableDamageFx: this.isDiagnosticDisableDamageFx(),
    });
  }

  private finishCurrentDiagnosticScene(): void {
    if (!this.diagnosticActive || this.diagnosticFinalizing || !this.benchmarkRecorder) return;
    const meta = collectDeviceMetadata(
      this.effectiveQuality,
      this.graphics.fpsLimit,
      this.canvas.width,
      this.canvas.height
    );
    const pass = this.benchmarkRecorder.finalize(meta);
    const scene = BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex];
    this.diagnosticResults.push({
      scene,
      sampleCount: pass.sampleCount,
      avgFps: pass.avgFps,
      low1Fps: pass.low1Fps,
      p95Ms: pass.p95Ms,
      worstFrameMs: pass.worstFrameMs,
      worstFrameCause: pass.worstFrameCause,
      avgUpdateMs: pass.avgUpdateMs,
      avgRenderMs: pass.avgRenderMs,
    });

    if (this.diagnosticSceneIndex + 1 < BENCHMARK_DIAGNOSTIC_SCENES.length) {
      this.startDiagnosticScene(this.diagnosticSceneIndex + 1);
      return;
    }

    this.diagnosticFinalizing = true;
    const scenesCopy = this.diagnosticResults.slice();
    const scene0AvgFps = scenesCopy[0]?.avgFps ?? 0;
    const qualitySnap = this.effectiveQuality;
    const fpsLimitSnap = this.graphics.fpsLimit;
    const cwSnap = this.canvas.width;
    const chSnap = this.canvas.height;
    const appVersion = getAppVersion();
    const onComplete = this.diagnosticCallbacks?.onComplete;

    this.cleanupDiagnosticState();
    this.returnToTitle();

    void collectDiagnosticEnvironment(scene0AvgFps).then((env) => {
      if (this.destroyed) return;
      const report: DiagnosticBenchmarkReport = {
        id: `diag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestampIso: new Date().toISOString(),
        appVersion,
        quality: qualitySnap,
        fpsLimit: fpsLimitSnap,
        canvasWidth: cwSnap,
        canvasHeight: chSnap,
        meta,
        env,
        scenes: scenesCopy,
      };
      onComplete?.(report);
    });
  }

  private abortDiagnosticBenchmark(reason: 'cancelled' | 'hidden'): void {
    if (!this.diagnosticActive) return;
    const onAborted = this.diagnosticCallbacks?.onAborted;
    this.cleanupDiagnosticState();
    this.returnToTitle();
    onAborted?.(reason);
  }

  private cleanupDiagnosticState(): void {
    this.diagnosticActive = false;
    this.diagnosticFinalizing = false;
    this.diagnosticPendingFinish = false;
    this.audio.setTemporaryMuted(false);
    this.restoreOriginalDesyncCanvas();
    this.randFn = Math.random;
    this.highScore = this.diagnosticSavedHighScore;
    if (this.diagnosticSavedGraphics) {
      this.graphics = { ...this.diagnosticSavedGraphics };
      this.effectiveQuality = this.diagnosticSavedEffectiveQuality;
      this.resize();
      this.onEffectiveQualityChange?.(this.effectiveQuality, false);
    }
    this.diagnosticSavedGraphics = null;
    this.diagnosticCallbacks = null;
    this.diagnosticResults = [];
  }

  private updateDiagnosticDirector(dt: number): void {
    if (!this.diagnosticActive) return;
    this.diagnosticElapsedSec += dt;
    this.player.invulnTimer = 2;
    this.player.hp = this.player.maxHp;

    const scene = BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex];
    if (scene === 'diag_c_no_damage_fx') {
      this.damageFlashTimer = 0;
    }
    if (scene === 'diag_c_no_damage_fx' || scene === 'diag_c_muted') {
      this.spawnIsolationEnemiesUpTo(20);
    }

    if (this.diagnosticElapsedSec >= BENCHMARK_DIAGNOSTIC_SCENE_SEC) {
      this.diagnosticPendingFinish = true;
    }
  }

  private pickBenchmarkEnemyType(): EnemyType {
    const r = this.rand();
    if (r < 0.36) return 'SCOUT';
    if (r < 0.68) return 'STRIKER';
    if (r < 0.86) return 'BASTION';
    return 'SPLITTER';
  }

  private switchBenchmarkShip(shipId: ShipId): void {
    if (this.activeShipId === shipId) return;
    this.activeShipId = shipId;
    this.applyShipBaseStats();
    this.player.hp = this.player.maxHp;
    this.hudDirty = true;
  }

  private clearArenaForBenchmarkBoss(): void {
    this.bossDeathTimer = 0;
    this.pendingBossClear = false;
    this.clearActiveBossSprite();
    this.waveSpawnQueue.length = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      this.releaseEnemyAt(i);
    }
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i].fromPlayer) {
        this.releaseBulletAt(i);
      }
    }
  }

  private updateBenchmarkDirector(dt: number): void {
    if (!this.benchmarkActive) return;
    this.benchmarkElapsedSec += dt;
    const t = this.benchmarkElapsedSec;

    if (t >= BENCHMARK_WARMUP_SEC && this.benchmarkPhaseStage === 0) {
      this.benchmarkPhaseStage = 1;
      this.benchmarkSubStage = -1;
      this.benchmarkActiveBossKind = null;
      if (this.benchmarkRecorder) {
        this.benchmarkRecorder.heapStartBytes = readJsHeapUsedBytes();
      }
    }

    if (t < BENCHMARK_COMMON_END_SEC) {
      // Phase 0/1 (0-30s): Dense Wave 8 common combat cycling all 4 ships (SOLARIS/VESPA/BASTILHA/PRISMA)
      this.wave = 8;
      this.benchmarkActiveBossKind = null;
      if (t >= BENCHMARK_WARMUP_SEC) {
        const commonSpan = BENCHMARK_COMMON_END_SEC - BENCHMARK_WARMUP_SEC;
        const shipIdx = Math.min(
          BENCHMARK_SHIP_SEQUENCE.length - 1,
          Math.floor(((t - BENCHMARK_WARMUP_SEC) / commonSpan) * BENCHMARK_SHIP_SEQUENCE.length)
        );
        if (shipIdx !== this.benchmarkSubStage) {
          this.benchmarkSubStage = shipIdx;
          this.switchBenchmarkShip(BENCHMARK_SHIP_SEQUENCE[shipIdx]);
        }
      }
      const targetPoolLoad = ENEMY_POOL_SIZE - 10; // 54/64 active+queued, leaving headroom for Splitter MINI_SCOUTs
      if (this.enemies.length + this.waveSpawnQueue.length < targetPoolLoad) {
        const deficit = targetPoolLoad - (this.enemies.length + this.waveSpawnQueue.length);
        for (let i = 0; i < deficit; i++) {
          this.waveSpawnQueue.push(this.pickBenchmarkEnemyType());
        }
      }
      if (this.spawnTimer > 0.04) {
        this.spawnTimer = 0.04;
      }
    } else if (t < BENCHMARK_MINIBOSS_END_SEC) {
      // Phase 2 (30-50s): Cycle all 3 Mini-Bosses (SENTINEL, REAPER, PRISM_MOTHER) + escorts
      const miniSpan = BENCHMARK_MINIBOSS_END_SEC - BENCHMARK_COMMON_END_SEC;
      const miniElapsed = t - BENCHMARK_COMMON_END_SEC;
      const miniIdx = Math.min(
        BENCHMARK_MINIBOSS_SEQUENCE.length - 1,
        Math.floor((miniElapsed / miniSpan) * BENCHMARK_MINIBOSS_SEQUENCE.length)
      );
      const spec = BENCHMARK_MINIBOSS_SEQUENCE[miniIdx];

      if (this.benchmarkPhaseStage < 2 || this.benchmarkSubStage !== miniIdx) {
        this.benchmarkPhaseStage = 2;
        this.benchmarkSubStage = miniIdx;
        this.benchmarkActiveBossKind = spec.kind;
        this.clearArenaForBenchmarkBoss();
        this.switchBenchmarkShip(spec.shipId);
        this.prepareWave(spec.wave);
        if (this.waveSpawnQueue[0] === 'MINI_BOSS') {
          this.waveSpawnQueue.shift();
          this.spawnEnemy('MINI_BOSS');
        }
        this.benchmarkEscortTimer = 2.6;
      }

      if (this.bossDeathTimer <= 0 && !this.pendingBossClear) {
        let hasMiniBoss = false;
        for (let i = 0; i < this.enemies.length; i++) {
          if (this.enemies[i].type === 'MINI_BOSS') {
            hasMiniBoss = true;
            break;
          }
        }
        if (!hasMiniBoss && t < BENCHMARK_MINIBOSS_END_SEC - 1.2) {
          this.wave = spec.wave;
          this.spawnEnemy('MINI_BOSS');
        }
        this.benchmarkEscortTimer -= dt;
        if (this.benchmarkEscortTimer <= 0) {
          this.benchmarkEscortTimer = 3.0;
          if (this.enemies.length < 7 && this.waveSpawnQueue.length < 3) {
            for (let i = 0; i < 3; i++) {
              this.waveSpawnQueue.push(this.rand() < 0.54 ? 'SCOUT' : 'STRIKER');
            }
          }
        }
      }
    } else {
      // Phase 3 (50-75s): Cycle all 3 Main Bosses (DREADNOUGHT, HYDRA, ECLIPSE) across phases 1 -> 2 -> 3
      const bossSpan = BENCHMARK_TOTAL_SEC - BENCHMARK_MINIBOSS_END_SEC;
      const bossElapsedTotal = Math.max(0, t - BENCHMARK_MINIBOSS_END_SEC);
      const sliceDur = bossSpan / BENCHMARK_MAINBOSS_SEQUENCE.length;
      const bossIdx = Math.min(
        BENCHMARK_MAINBOSS_SEQUENCE.length - 1,
        Math.floor(bossElapsedTotal / sliceDur)
      );
      const spec = BENCHMARK_MAINBOSS_SEQUENCE[bossIdx];

      if (this.benchmarkPhaseStage < 3 || this.benchmarkSubStage !== bossIdx) {
        this.benchmarkPhaseStage = 3;
        this.benchmarkSubStage = bossIdx;
        this.benchmarkActiveBossKind = spec.kind;
        this.clearArenaForBenchmarkBoss();
        this.switchBenchmarkShip(spec.shipId);
        this.prepareWave(spec.wave);
        if (this.waveSpawnQueue[0] === 'BOSS') {
          this.waveSpawnQueue.shift();
          this.spawnEnemy('BOSS');
        }
        this.benchmarkEscortTimer = 2.6;
      }

      const sliceElapsed = bossElapsedTotal - bossIdx * sliceDur;
      const forcedPhase = sliceElapsed < sliceDur * 0.33 ? 1 : sliceElapsed < sliceDur * 0.66 ? 2 : 3;
      let bossFound = false;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.type === 'BOSS') {
          bossFound = true;
          const minHp =
            forcedPhase === 1
              ? Math.ceil(e.maxHp * 0.72)
              : forcedPhase === 2
                ? Math.ceil(e.maxHp * 0.4)
                : Math.max(12, Math.ceil(e.maxHp * 0.14));
          const maxHp =
            forcedPhase === 1
              ? e.maxHp
              : forcedPhase === 2
                ? Math.floor(e.maxHp * 0.58)
                : Math.floor(e.maxHp * 0.28);
          if (e.hp > maxHp) {
            e.hp = maxHp;
          }
          if (e.hp < minHp) {
            e.hp = minHp;
          }
          e.phase = forcedPhase;
          break;
        }
      }
      if (!bossFound && this.bossDeathTimer <= 0) {
        this.wave = spec.wave;
        this.spawnEnemy('BOSS');
      }

      this.benchmarkEscortTimer -= dt;
      if (this.benchmarkEscortTimer <= 0) {
        this.benchmarkEscortTimer = 3.2;
        if (this.enemies.length < 7 && this.waveSpawnQueue.length < 3) {
          for (let i = 0; i < 3; i++) {
            this.waveSpawnQueue.push(this.rand() < 0.5 ? 'SCOUT' : 'STRIKER');
          }
        }
      }
    }

    if (t >= BENCHMARK_TOTAL_SEC) {
      this.benchmarkPendingFinish = true;
    }
  }

  private getUpgradeLevel(id: UpgradeId): number {
    return this.upgrades[id] ?? 0;
  }

  public getActiveShipId(): ShipId {
    return this.isAutomatedTest() && !this.benchmarkActive ? DEFAULT_SHIP_ID : this.activeShipId;
  }

  private getActiveSkinId(): SkinId {
    return this.isAutomatedTest() ? DEFAULT_SKIN_ID : this.activeSkinId;
  }

  private applyShipBaseStats(): void {
    const def = SHIP_DEFS[this.getActiveShipId()];
    const fragilePenalty = this.activeModifiers.includes('fragileHull') ? 1 : 0;
    this.player.maxHp = Math.max(1, def.stats.maxHp - fragilePenalty);
    this.player.dashMaxCooldown = 1.3 * def.stats.dashCooldownMult;
    this.bastilhaWaveShieldReady = def.stats.contactShieldPerWave > 0;
  }

  public getGameMode(): GameMode {
    return this.gameMode;
  }

  public startInteractiveTutorial(): void {
    this.tutorialStep = 1;
    this.tutorialMoveDist = 0;
    this.tutorialHits = 0;
    this.emitHud();
  }

  public skipInteractiveTutorial(): void {
    this.tutorialStep = 0;
    this.tutorialMoveDist = 0;
    this.tutorialHits = 0;
    this.emitHud();
  }

  private resetRunUpgrades(): void {
    this.applyShipBaseStats();
    this.player.overdriveDuration = 5.5;
    this.upgrades = {};
    this.upgradesVersion += 1;
    this.upgradeTier = null;
    this.upgradeChoices = [];
    this.upgradeRerolls = STARTING_UPGRADE_REROLLS;
    this.upgradeRerollSeq = 0;
    this.upgradeNoRareStreak = 0;
    this.upgradeUsedRerollThisScreen = false;
    this.emergencyRepairCooldownWaves = 0;
    this.emergencyRepairHealAmount = 3;
    this.bossDeathTimer = 0;
    this.bossDeathSubIndex = 0;
    this.pendingBossClear = false;
    this.defeatedBossKinds.clear();
    this.offeredExclusiveCards.clear();
    this.dashTrailSpawnAccum = 0;
    for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
      this.dashTrailPool[i].active = false;
    }
  }

  public startNewGame(options?: { mode?: GameMode; modifiers?: ModifierId[] }): void {
    const mode: GameMode = options?.mode ?? 'standard';
    // Só o modo padrão substitui o save; Desafio Diário e Boss Rush nunca salvam,
    // então não podem apagar o "Continuar" da partida normal.
    if (!this.isAutomatedTest() && mode === 'standard') {
      this.clearSavedGame();
    }
    const modifiers: ModifierId[] = options?.modifiers ? [...options.modifiers] : [];
    this.gameMode = mode;
    this.activeModifiers = modifiers;
    this.scoreMultiplier = computeScoreMultiplier(modifiers);
    this.goldenShowerTimer = 0;
    this.tutorialStep = 0;
    this.tutorialMoveDist = 0;
    this.tutorialHits = 0;
    this.biomeJumpT = -1;
    this.biomeJumpPending = false;
    if (!this.isAutomatedTest()) {
      this.randFn = Math.random;
      this.gameplayRngFn = mode === 'daily' ? createSeededRng(getDailySeed()) : null;
    }

    this.audio.setMusicPaused(false);
    this.audio.setMusicUpgradeLow(false);
    this.audio.stopMenuMusic(0.6, true);
    this.audio.unlock();
    this.audio.warmUp(true);
    if (!this.isAutomatedTest()) {
      this.audio.preloadMusic(mode === 'bossRush' ? 'boss' : 'battle');
    }
    this.activeShipId = this.hangarData.selectedShip;
    this.activeSkinId = this.hangarData.selectedSkin;
    this.audio.preloadShotSamples(this.activeShipId);
    this.resetRunUpgrades();
    this.countdownTimer = 0;
    this.lastCountdownInt = 0;
    this.pausedFromState = 'PLAYING';
    this.score = 0;
    this.newRecord = false;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    const startWave = mode === 'bossRush' ? 5 : 1;
    this.wave = startWave;
    this.kills = 0;
    this.resetRunStats();
    this.runMaxWave = startWave;
    this.arenaZoom = 1;
    this.hitstopTimer = 0;
    this.resetTimeScale();
    this.shakeIntensity = 0;
    this.phaseShakeTimer = 0;
    this.damageFlashTimer = 0;
    this.repairAnimTimer = 0;
    this.repairMoteAccum = 0;
    this.hullHealProgress = 0;

    this.playerDying = false;
    this.playerDetonated = false;
    this.playerDeathTimer = 0;
    this.playerVentAccum = 0;
    this.playerSubBlastIndex = 0;

    this.player.x = this.width / 2;
    this.player.y = this.height / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 1.0;
    this.player.fireTimer = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.dashBufferTimer = 0;
    this.player.overdriveCharge = 0;
    this.player.overdriveTimer = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.recoil = 0;

    this.releaseAllEntities();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;

    this.generateCombatScenery();
    this.warmActiveQualityCaches();
    this.cutsceneStarted = false;
    this.state = 'INTRO_CUTSCENE';
    this.resetAutoQualityWindow(performance.now(), 2000);
    this.audio.playCutsceneWarpSequence();
    this.emitHud();

    if (this.cutsceneController) {
      this.cutsceneController.preloadImages();
      this.cutsceneController.init();
      this.cutsceneStarted = true;
    } else {
      void this.ensureCutsceneController().then((ctrl) => {
        if (this.destroyed) return;
        ctrl.preloadImages();
        if (this.state === 'INTRO_CUTSCENE' && !this.cutsceneStarted) {
          ctrl.init();
          this.cutsceneStarted = true;
        }
      });
    }
  }

  public setTutorialActive(active: boolean): void {
    this.tutorialActive = active;
  }

  private generateCombatScenery(): void {
    const nebulaPalettes = [
      { coreRgb: '124, 58, 237', midRgb: '217, 70, 239', accentRgb: '56, 189, 248' },
      { coreRgb: '13, 148, 136', midRgb: '62, 193, 176', accentRgb: '96, 165, 250' },
      { coreRgb: '217, 119, 6', midRgb: '225, 29, 72', accentRgb: '245, 158, 11' },
      { coreRgb: '29, 78, 216', midRgb: '6, 182, 212', accentRgb: '167, 139, 250' },
      { coreRgb: '190, 24, 93', midRgb: '124, 58, 237', accentRgb: '244, 114, 182' },
      { coreRgb: '180, 83, 9', midRgb: '192, 132, 252', accentRgb: '56, 189, 248' },
    ];
    const biome = this.getBiomeIndex();
    this.sceneryBiome = biome;
    const nebPool = BIOME_NEBULA_POOLS[biome];
    const nebPal = nebulaPalettes[nebPool[Math.floor(this.rand() * nebPool.length)]];
    const nebX = 0.14 + this.rand() * 0.72;
    const nebY = 0.16 + this.rand() * 0.68;
    const nebScale = 0.34 + this.rand() * 0.24;
    const lobes: typeof this.combatNebula.lobes = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (this.rand() - 0.5) * 0.6;
      const dist = i === 0 ? 0.04 : 0.16 + this.rand() * 0.24;
      lobes.push({
        dx: Math.cos(a) * dist,
        dy: Math.sin(a) * dist,
        rx: 0.45 + this.rand() * 0.45,
        ry: 0.28 + this.rand() * 0.34,
        rot: this.rand() * Math.PI,
        colorIdx: (i % 3) as 0 | 1 | 2,
        alpha: i === 0 ? 0.16 : 0.08 + this.rand() * 0.08,
      });
    }
    this.combatNebula = {
      normX: nebX,
      normY: nebY,
      scale: nebScale,
      rotation: this.rand() * Math.PI * 2,
      coreRgb: nebPal.coreRgb,
      midRgb: nebPal.midRgb,
      accentRgb: nebPal.accentRgb,
      lobes,
    };
    if (this.width > 0 && this.height > 0) {
      this.rebuildNebulaCache(this.width, this.height);
    } else {
      this.nebulaCache = null;
    }

    const planetPalettes = [
      { litHex: '#FB923C', midHex: '#C2410C', darkHex: '#250F06', rimRgb: '253, 186, 116', bandRgb: '255, 237, 213' },
      { litHex: '#38BDF8', midHex: '#1D4ED8', darkHex: '#0A152E', rimRgb: '125, 211, 252', bandRgb: '224, 242, 254' },
      { litHex: '#34D399', midHex: '#065F46', darkHex: '#04241B', rimRgb: '110, 231, 183', bandRgb: '209, 250, 229' },
      { litHex: '#F87171', midHex: '#991B1B', darkHex: '#24090A', rimRgb: '252, 165, 165', bandRgb: '254, 226, 226' },
      { litHex: '#C084FC', midHex: '#5B21B6', darkHex: '#170B33', rimRgb: '221, 214, 254', bandRgb: '243, 232, 255' },
      { litHex: '#E8B84B', midHex: '#92400E', darkHex: '#241305', rimRgb: '253, 230, 138', bandRgb: '254, 243, 199' },
    ];
    const moonPalettes = [
      { litHex: '#CBD5E1', midHex: '#64748B', darkHex: '#1E293B', rimRgb: '226, 232, 240' },
      { litHex: '#E7D6BE', midHex: '#9C8364', darkHex: '#2B2219', rimRgb: '245, 232, 211' },
      { litHex: '#BAE6FD', midHex: '#3B82F6', darkHex: '#0F1D3A', rimRgb: '186, 230, 253' },
      { litHex: '#FCA5A5', midHex: '#9F3A3A', darkHex: '#2A1014', rimRgb: '254, 202, 202' },
    ];
    const starPalettes = [
      { coreHex: '#FFF9E6', coronaRgb: '251, 191, 36' },
      { coreHex: '#F0F9FF', coronaRgb: '56, 189, 248' },
      { coreHex: '#FFF1F2', coronaRgb: '251, 113, 133' },
      { coreHex: '#FEFCE8', coronaRgb: '244, 239, 230' },
    ];
    const blackHolePalettes = [
      { accretionRgb: '59, 130, 246', secondaryRgb: '168, 85, 247', hotRgb: '235, 248, 255' },
      { accretionRgb: '56, 189, 248', secondaryRgb: '129, 140, 248', hotRgb: '240, 249, 255' },
      { accretionRgb: '245, 158, 11', secondaryRgb: '234, 88, 12', hotRgb: '255, 247, 224' },
    ];

    // Aspect-safe non-overlapping placement across standard & Wave 10+ expanded space
    const placed: Array<{ x: number; y: number; clearance: number }> = [];
    const bodies: typeof this.sceneryBodies = [];

    const isClear = (cx: number, cy: number, clearance: number, avoidNebulaCore = false): boolean => {
      if (avoidNebulaCore && Math.hypot(cx - nebX, cy - nebY) < clearance + 0.24) {
        return false;
      }
      for (let i = 0; i < placed.length; i++) {
        const o = placed[i];
        // Check both landscape & square aspect distances so objects never touch on any screen ratio
        const dMin = Math.hypot((cx - o.x) * 0.85, cy - o.y);
        if (dMin < clearance + o.clearance + 0.065) {
          return false;
        }
      }
      return true;
    };

    const pickDispersedPos = (
      clearance: number,
      minX: number,
      maxX: number,
      minY: number,
      maxY: number,
      avoidNebulaCore: boolean
    ): { x: number; y: number } | null => {
      for (let attempt = 0; attempt < 96; attempt++) {
        const cx = minX + this.rand() * (maxX - minX);
        const cy = minY + this.rand() * (maxY - minY);
        if (isClear(cx, cy, clearance, avoidNebulaCore)) {
          return { x: cx, y: cy };
        }
      }
      return null;
    };

    // 1. Place 1-2 Planets (avoiding Nebula core)
    const planetCount = this.rand() < 0.55 ? 2 : 1;
    const planetPositions: Array<{ x: number; y: number; clearance: number; scale: number }> = [];
    for (let i = 0; i < planetCount; i++) {
      const plPal = planetPalettes[Math.floor(this.rand() * planetPalettes.length)];
      const scale = (i === 0 ? 0.066 : 0.05) + this.rand() * 0.045;
      const hasRings = this.rand() < 0.56;
      const clearance = scale * (hasRings ? 2.18 : 1.52);
      const pos =
        i === 0
          ? pickDispersedPos(clearance, 0.12, 0.88, 0.14, 0.86, true)
          : pickDispersedPos(clearance, -0.08, 1.08, -0.06, 1.06, true);
      if (!pos) continue;

      placed.push({ x: pos.x, y: pos.y, clearance });
      planetPositions.push({ x: pos.x, y: pos.y, clearance, scale });
      bodies.push({
        kind: 'planet',
        normX: pos.x,
        normY: pos.y,
        scale,
        clearance,
        lightAngle: this.rand() * Math.PI * 2,
        litHex: plPal.litHex,
        midHex: plPal.midHex,
        darkHex: plPal.darkHex,
        rimRgb: plPal.rimRgb,
        bandRgb: plPal.bandRgb,
        hasRings,
        ringTilt: (this.rand() - 0.5) * 1.15,
      });
    }

    // 2. Place 1-2 Black Holes (well separated from planets, nebula core & each other)
    const bhCount = this.rand() < 0.45 ? 2 : 1;
    for (let i = 0; i < bhCount; i++) {
      const bhPal = blackHolePalettes[Math.floor(this.rand() * blackHolePalettes.length)];
      const scale = 0.044 + this.rand() * 0.022;
      const clearance = scale * 2.8;
      const pos =
        i === 0
          ? pickDispersedPos(clearance, 0.1, 0.9, 0.12, 0.88, true)
          : pickDispersedPos(clearance, -0.08, 1.08, -0.06, 1.06, true);
      if (!pos) continue;

      const debrisCount = 11 + Math.floor(this.rand() * 5);
      const debris: Array<{
        angleOffset: number;
        orbitMul: number;
        speed: number;
        sizeMul: number;
        rotOffset: number;
        rotSpeed: number;
        pts: Array<{ a: number; r: number }>;
      }> = [];
      for (let d = 0; d < debrisCount; d++) {
        const verts = 6 + (d % 2);
        const pts: Array<{ a: number; r: number }> = [];
        for (let v = 0; v < verts; v++) {
          pts.push({
            a: (v / verts) * Math.PI * 2 + (this.rand() - 0.5) * 0.25,
            r: 0.65 + this.rand() * 0.48,
          });
        }
        const orbitMul = 1.48 + this.rand() * 1.18;
        debris.push({
          angleOffset: this.rand() * Math.PI * 2,
          orbitMul,
          speed: (0.28 + (2.7 - orbitMul) * 0.24) * (0.85 + this.rand() * 0.3),
          sizeMul: 0.055 + this.rand() * 0.095,
          rotOffset: this.rand() * Math.PI * 2,
          rotSpeed: (this.rand() - 0.5) * 1.2,
          pts,
        });
      }

      placed.push({ x: pos.x, y: pos.y, clearance });
      bodies.push({
        kind: 'black_hole',
        normX: pos.x,
        normY: pos.y,
        scale,
        clearance,
        diskTilt: (this.rand() < 0.5 ? -1 : 1) * (0.18 + this.rand() * 0.36),
        accretionRgb: bhPal.accretionRgb,
        secondaryRgb: bhPal.secondaryRgb,
        hotRgb: bhPal.hotRgb,
        spinDir: this.rand() < 0.5 ? 1 : -1,
        flareSide: this.rand() < 0.5 ? 1 : -1,
        debris,
      });
    }

    // 3. Place 1-2 Luminous Stars (dispersed across arena & outer expanded space)
    const starCount = 1 + (this.rand() < 0.65 ? 1 : 0);
    for (let i = 0; i < starCount; i++) {
      const stPal = starPalettes[Math.floor(this.rand() * starPalettes.length)];
      const scale = 0.024 + this.rand() * 0.018;
      const clearance = scale * 2.4;
      const pos =
        i === 0
          ? pickDispersedPos(clearance, 0.06, 0.94, 0.08, 0.92, false)
          : pickDispersedPos(clearance, -0.12, 1.12, -0.1, 1.1, false);
      if (!pos) continue;
      placed.push({ x: pos.x, y: pos.y, clearance });
      bodies.push({
        kind: 'star_body',
        normX: pos.x,
        normY: pos.y,
        scale,
        clearance,
        coreHex: stPal.coreHex,
        coronaRgb: stPal.coronaRgb,
        rayAngle: this.rand() * Math.PI * 0.5,
        pulseOffset: this.rand() * Math.PI * 2,
      });
    }

    // 4. Place 2-3 Natural Satellites (moons — at least one orbiting near a planet without overlapping, others dispersed)
    const moonCount = 2 + (this.rand() < 0.55 ? 1 : 0);
    for (let i = 0; i < moonCount; i++) {
      const mPal = moonPalettes[Math.floor(this.rand() * moonPalettes.length)];
      const scale = 0.016 + this.rand() * 0.012;
      const clearance = scale * 1.45;
      let pos: { x: number; y: number } | null = null;

      if (i === 0 && planetPositions.length > 0) {
        const host = planetPositions[0];
        const orbitDist = host.clearance + clearance + 0.09 + this.rand() * 0.06;
        for (let aTry = 0; aTry < 32; aTry++) {
          const ang = this.rand() * Math.PI * 2;
          const cx = host.x + Math.cos(ang) * orbitDist;
          const cy = host.y + Math.sin(ang) * orbitDist;
          if (cx >= -0.08 && cx <= 1.08 && cy >= -0.06 && cy <= 1.06 && isClear(cx, cy, clearance, false)) {
            pos = { x: cx, y: cy };
            break;
          }
        }
      }
      if (!pos) {
        pos = pickDispersedPos(clearance, -0.08, 1.08, -0.06, 1.06, false);
      }
      if (!pos) continue;

      placed.push({ x: pos.x, y: pos.y, clearance });
      const craters: Array<{ dx: number; dy: number; r: number }> = [];
      for (let c = 0; c < 4; c++) {
        const ca = this.rand() * Math.PI * 2;
        const cd = 0.16 + this.rand() * 0.44;
        craters.push({
          dx: Math.cos(ca) * cd,
          dy: Math.sin(ca) * cd,
          r: 0.14 + this.rand() * 0.16,
        });
      }
      bodies.push({
        kind: 'moon',
        normX: pos.x,
        normY: pos.y,
        scale,
        clearance,
        lightAngle: this.rand() * Math.PI * 2,
        litHex: mPal.litHex,
        midHex: mPal.midHex,
        darkHex: mPal.darkHex,
        rimRgb: mPal.rimRgb,
        craters,
      });
    }

    this.sceneryBodies = bodies;
    this.sceneryBodyCaches = new Array(bodies.length).fill(null);
  }

  private getCutsceneHost(): CutsceneHost {
    if (this.cutsceneHost) return this.cutsceneHost;
    const engine = this;
    this.cutsceneHost = {
      get width() {
        return engine.width;
      },
      get height() {
        return engine.height;
      },
      get dpr() {
        return engine.dpr;
      },
      get ambientTime() {
        return engine.ambientTime;
      },
      get effectiveQuality() {
        return engine.effectiveQuality;
      },
      get player() {
        return engine.player;
      },
      get warpStreaks() {
        return engine.warpStreaks;
      },
      get playerFrontSprite() {
        return engine.sprites.PLAYER_FRONT;
      },
      getEnemySpriteNormal(type: EnemyType) {
        const spriteKey: keyof typeof SPRITE_URLS =
          type === 'MINI_BOSS' || type === 'BOSS'
            ? 'BASTION'
            : type === 'MINI_SCOUT'
              ? 'SCOUT'
              : type;
        return engine.sprites[spriteKey]?.normal;
      },
      getGlowSprite(color: string, radius: number) {
        return engine.getGlowSprite(color, radius);
      },
      ensureCutsceneBeamSprites() {
        return engine.ensureCutsceneBeamSprites();
      },
      ensureCutsceneRingSprites() {
        return engine.ensureCutsceneRingSprites();
      },
      clearParticlesAndShockwaves() {
        for (let i = 0; i < PARTICLE_POOL_SIZE; i++) engine.particles[i].active = false;
        for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) engine.shockwaves[i].active = false;
      },
      spawnShockwave(x, y, maxRadius, color, lineWidth, maxLife, astrolabe) {
        engine.spawnShockwave(x, y, maxRadius, color, lineWidth, maxLife, astrolabe);
      },
      spawnParticle(x, y, vx, vy, size, maxLife, color, drag, kind, growth, angle, vAngle, essential) {
        engine.spawnParticle(
          x,
          y,
          vx,
          vy,
          size,
          maxLife,
          color,
          drag,
          kind,
          growth,
          angle,
          vAngle,
          essential
        );
      },
      spawnAstrolabeExplosion(x, y, primaryColor, secondaryColor, scale) {
        engine.spawnAstrolabeExplosion(x, y, primaryColor, secondaryColor, scale);
      },
      updateParticlesAndWaves(dt: number) {
        engine.updateParticlesAndWaves(dt);
      },
      renderParticlesAndWaves(ctx: CanvasRenderingContext2D) {
        engine.renderParticlesAndWaves(ctx);
      },
      renderBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
        engine.renderBackdrop(ctx, w, h);
      },
      renderEnemyThrusters(ctx: CanvasRenderingContext2D, e: Enemy, drawSize: number) {
        engine.renderEnemyThrusters(ctx, e, drawSize);
      },
      drawShipHull(ctx: CanvasRenderingContext2D, thrusting: boolean, boost: number, dying: boolean) {
        engine.drawShipHull(ctx, thrusting, boost, dying);
      },
      setShakeIntensity(intensity: number) {
        engine.shakeIntensity = intensity;
      },
      setViewTransform(ws, wtX, wtY, minX, maxX, minY, maxY) {
        engine.renderWs = ws;
        engine.renderWtX = wtX;
        engine.renderWtY = wtY;
        engine.viewMinX = minX;
        engine.viewMaxX = maxX;
        engine.viewMinY = minY;
        engine.viewMaxY = maxY;
      },
      playRiftExitSound() {
        engine.audio.playCutsceneRiftExit();
      },
      playShootSound(overdrive: boolean) {
        engine.audio.playShoot(overdrive, engine.getActiveShipId());
      },
      playSlowMoExplosionSound() {
        engine.audio.playSlowMoExplosion();
      },
      markImageLoaded() {
        engine.profAsyncMarkers |= MARKER_IMAGE_LOAD;
      },
      onCutsceneEnded(skipped: boolean) {
        engine.finishCutsceneToGameplay(skipped);
      },
    };
    return this.cutsceneHost;
  }

  private ensureCutsceneController(): Promise<CutsceneController> {
    if (this.cutsceneController) {
      return Promise.resolve(this.cutsceneController);
    }
    if (!this.cutsceneLoadPromise) {
      this.cutsceneLoadPromise = import('./cutscene').then(({ CutsceneController }) => {
        const ctrl = new CutsceneController(this.getCutsceneHost());
        this.cutsceneController = ctrl;
        if (!this.destroyed && this.width > 0 && this.height > 0) {
          ctrl.warmupSprites(this.width, this.height);
        }
        return ctrl;
      });
    }
    return this.cutsceneLoadPromise;
  }

  private scheduleCutscenePreload(): void {
    if (this.cutsceneIdleScheduled || this.cutsceneController) return;
    this.cutsceneIdleScheduled = true;
    const run = () => {
      this.cutsceneIdleHandle = null;
      if (this.destroyed) return;
      void this.ensureCutsceneController().then((ctrl) => {
        if (!this.destroyed) {
          ctrl.preloadImages();
        }
      });
    };
    const rIC = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    if (typeof rIC === 'function') {
      this.cutsceneIdleHandle = rIC(run, { timeout: 2500 });
    } else {
      this.cutsceneIdleHandle = window.setTimeout(run, 1200);
    }
  }

  public skipCutscene(): void {
    if (this.state !== 'INTRO_CUTSCENE') return;
    this.audio.stopCutsceneAudio();
    this.finishCutsceneToGameplay(true);
  }

  private finishCutsceneToGameplay(skipped: boolean): void {
    this.state = 'PLAYING';
    this.resetAutoQualityWindow(performance.now(), 2000);
    this.arenaZoom = 1;
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;

    this.player.x = this.width / 2;
    this.player.y = this.height / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.invulnTimer = 1.1;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
    this.player.recoil = 0;

    if (skipped) {
      this.shakeIntensity = 0;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
      for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;
      this.spawnShockwave(this.player.x, this.player.y, 120, PALETTE.brass, 2.5, 0.45, true);
    }

    this.prepareWave(this.gameMode === 'bossRush' ? 5 : 1);
    this.emitHud();
    this.onCutsceneComplete?.();
  }

  public togglePause(): void {
    if (this.playerDying || this.isAutomatedTest()) return;
    if (this.state === 'PLAYING' || this.state === 'COUNTDOWN') {
      this.pausedFromState = this.state;
      this.state = 'PAUSED';
      this.resetTimeScale();
      this.resetAutoQualityWindow(performance.now(), 2000);
      this.clearAllInputs();
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = this.pausedFromState;
      const now = performance.now();
      this.lastTime = now;
      this.fpsLastActiveFrameTime = 0;
      this.resetAutoQualityWindow(now, 2000);
      void this.audio.resume();
      this.emitHud();
    }
  }

  public setOnSaveChanged(cb: ((summary: SaveSummary | null) => void) | undefined): void {
    this.onSaveChanged = cb;
  }

  public setOnAchievementUnlocked(cb: ((id: AchievementId) => void) | undefined): void {
    this.onAchievementUnlocked = cb;
  }

  private getBiomeIndex(): number {
    return Math.floor((Math.max(1, this.wave) - 1) / 10) % BIOME_NEBULA_POOLS.length;
  }

  public setOnRunComplete(cb: ((summary: RunSummaryData) => void) | undefined): void {
    this.onRunComplete = cb;
  }

  public getLastRunSummary(): RunSummaryData | null {
    return this.lastRunSummary;
  }

  private resetTimeScale(): void {
    this.timeScale = 1;
    this.slowMoStartScale = 1;
    this.slowMoHoldTimer = 0;
    this.slowMoRecoverTimer = 0;
    this.slowMoRecoverDuration = BOSS_SLOWMO_RECOVER_SEC;
  }

  private triggerSlowMo(scale: number, holdSec: number, recoverSec: number): void {
    if (this.isAutomatedTest()) return;
    let targetScale = scale;
    let targetHold = holdSec;
    let targetRecover = recoverSec;
    if (this.effectiveQuality === 'low') {
      targetScale = Math.max(targetScale, LOW_QUALITY_SLOWMO_SCALE);
      targetHold = Math.min(targetHold, LOW_QUALITY_SLOWMO_HOLD_SEC);
      targetRecover = Math.min(targetRecover, LOW_QUALITY_SLOWMO_RECOVER_SEC);
    }
    this.timeScale = targetScale;
    this.slowMoStartScale = targetScale;
    this.slowMoHoldTimer = targetHold;
    this.slowMoRecoverTimer = targetRecover;
    this.slowMoRecoverDuration = Math.max(0.01, targetRecover);
  }

  private clearChainQueue(): void {
    for (let i = 0; i < CHAIN_QUEUE_CAPACITY; i++) {
      this.chainQueue[i].active = false;
      this.chainQueue[i].slot = -1;
    }
    for (let i = 0; i < CHAIN_MAX_ACTIVE; i++) {
      this.chainSlotPending[i] = 0;
    }
    this.chainKillIds.length = 0;
  }

  private enqueueChainExplosion(
    x: number,
    y: number,
    color: string,
    parentDepth: number,
    parentSlot: number
  ): void {
    const nextDepth = parentDepth + 1;
    if (nextDepth > CHAIN_MAX_LINKS) return;

    let slot = parentSlot;
    if (slot < 0) {
      for (let s = 0; s < CHAIN_MAX_ACTIVE; s++) {
        if (this.chainSlotPending[s] === 0) {
          slot = s;
          break;
        }
      }
      if (slot < 0) return; // Max simultaneous chains reached
    }

    let entryIdx = -1;
    for (let i = 0; i < CHAIN_QUEUE_CAPACITY; i++) {
      if (!this.chainQueue[i].active) {
        entryIdx = i;
        break;
      }
    }
    if (entryIdx < 0) return;

    const entry = this.chainQueue[entryIdx];
    entry.active = true;
    entry.x = x;
    entry.y = y;
    entry.delay = CHAIN_EXPLOSION_DELAY;
    entry.depth = nextDepth;
    entry.slot = slot;
    entry.color = color;
    this.chainSlotPending[slot] += 1;
  }

  private updateChainExplosions(dt: number): void {
    const r = CHAIN_EXPLOSION_RADIUS;
    const dmg = 1 * CHAIN_DAMAGE_MULT;
    const spawnExtraParticles = this.effectiveQuality !== 'low';
    const burstCount = this.effectiveQuality === 'high' ? 6 : 4;

    for (let i = 0; i < CHAIN_QUEUE_CAPACITY; i++) {
      const entry = this.chainQueue[i];
      if (!entry.active) continue;
      entry.delay -= dt;
      if (entry.delay > 0) continue;

      const ex = entry.x;
      const ey = entry.y;
      const depth = entry.depth;
      const slot = entry.slot;
      const color = entry.color;

      entry.active = false;
      entry.slot = -1;
      if (slot >= 0 && this.chainSlotPending[slot] > 0) {
        this.chainSlotPending[slot] -= 1;
      }

      this.spawnShockwave(ex, ey, r, color, 2.2, 0.28, false);
      if (spawnExtraParticles) {
        this.spawnBurst(ex, ey, burstCount, color, 165, 2.4, true);
      }

      // Gather killed enemy IDs first so destroyEnemy never runs inside a mutating loop
      this.chainKillIds.length = 0;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (!e || e.hp <= 0 || e.type === 'MINI_BOSS' || e.type === 'BOSS') continue;
        const dx = e.x - ex;
        const dy = e.y - ey;
        const hitR = r + e.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          e.hp -= dmg;
          e.hitFlash = 0.12;
          if (e.hp <= 0) {
            this.chainKillIds.push(e.id);
          }
        }
      }

      for (let k = 0; k < this.chainKillIds.length; k++) {
        const killId = this.chainKillIds[k];
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          if (this.enemies[j].id === killId) {
            this.destroyEnemy(j, false, depth, slot, true);
            break;
          }
        }
      }
      this.chainKillIds.length = 0;
    }
  }

  private resetRunStats(): void {
    this.resetTimeScale();
    this.clearChainQueue();
    this.runElapsedTime = 0;
    this.runMaxWave = 1;
    for (let i = 0; i < ENEMY_TYPE_COUNT; i++) {
      this.runKillsByType[i] = 0;
    }
    this.runMiniBossesDefeated = 0;
    this.runBossesDefeated = 0;
    this.runDamageTaken = 0;
    this.runSparksCollected = 0;
    this.runDashesUsed = 0;
    this.runGrazes = 0;
    this.grazeComboCooldown = 0;
    this.runShotsFired = 0;
    this.runShotsHit = 0;
    this.runUpgradeRarityCounts.common = 0;
    this.runUpgradeRarityCounts.rare = 0;
    this.runUpgradeRarityCounts.legendary = 0;
    this.runRerollsUsed = 0;
    this.runLastDamageSource = null;
    this.runBossWaveDamageTaken = 0;
    this.runMaxComboHits = 0;
    this.runUnlockedAchievements.length = 0;
    this.runUnlockedHangarItems.length = 0;
    this.lastRunSummary = null;
  }

  private evaluateAndPersistHangarUnlocks(miniBossNoDamage: boolean): HangarUnlockToast[] {
    if (this.isAutomatedTest()) return [];
    const stats = loadStats();
    const maxWave = Math.max(this.runMaxWave, this.wave);
    const { next, newlyUnlocked, changed } = evaluateHangarUnlocks(this.hangarData, {
      shipId: this.getActiveShipId(),
      maxWave,
      runMainBossesDefeated: this.runBossesDefeated,
      runMiniBossesDefeated: this.runMiniBossesDefeated,
      totalBossesDefeated: (stats.totalMainBossesDefeated ?? 0) + this.runBossesDefeated,
      totalAnyBossesDefeated:
        stats.totalBossesDefeated + this.runBossesDefeated + this.runMiniBossesDefeated,
      miniBossNoDamage,
      maxComboHitsInRun: this.runMaxComboHits,
    });
    if (changed) {
      this.hangarData = next;
      saveHangarData(next);
    }
    if (newlyUnlocked.length > 0) {
      for (let i = 0; i < newlyUnlocked.length; i++) {
        const item = newlyUnlocked[i];
        const exists = this.runUnlockedHangarItems.some(
          (u) => u.kind === item.kind && u.id === item.id
        );
        if (!exists) {
          this.runUnlockedHangarItems.push(item);
          this.onHangarUnlock?.(item);
        }
      }
    }
    return newlyUnlocked;
  }

  private tryUnlockMidRunAchievement(id: AchievementId): void {
    if (this.isAutomatedTest()) return;
    if (this.runUnlockedAchievements.includes(id)) return;
    if (unlockAchievementNow(id)) {
      this.runUnlockedAchievements.push(id);
      this.onAchievementUnlocked?.(id);
    }
  }

  private finalizeCompletedRun(): void {
    if (this.isAutomatedTest()) return;
    const accuracyPct = computeAccuracyPct(this.runShotsFired, this.runShotsHit);
    const maxWave = Math.max(this.runMaxWave, this.wave);
    const draft: RunSummaryData = {
      wave: this.wave,
      maxWave,
      score: Math.round(this.score),
      highScore: Math.round(this.highScore),
      newRecord: this.newRecord,
      timeSec: Math.max(0, Math.round(this.runElapsedTime * 10) / 10),
      kills: Math.max(0, Math.round(this.kills)),
      killsByType: this.runKillsByType.slice(),
      miniBossesDefeated: this.runMiniBossesDefeated,
      bossesDefeated: this.runBossesDefeated,
      maxCombo: Math.max(1, Math.round(this.maxCombo)),
      damageTaken: this.runDamageTaken,
      sparksCollected: this.runSparksCollected,
      dashesUsed: this.runDashesUsed,
      grazes: this.runGrazes,
      shotsFired: this.runShotsFired,
      shotsHit: this.runShotsHit,
      accuracyPct,
      upgrades: { ...this.upgrades },
      upgradeRarityCounts: { ...this.runUpgradeRarityCounts },
      rerollsUsed: this.runRerollsUsed,
      causeEnemyType: this.runLastDamageSource,
      unlockedAchievements: [],
      shipId: this.getActiveShipId(),
      unlockedHangarItems: [...this.runUnlockedHangarItems],
      finishedAt: Date.now(),
    };
    this.evaluateAndPersistHangarUnlocks(false);
    draft.unlockedHangarItems = [...this.runUnlockedHangarItems];
    const { newlyUnlocked } = recordCompletedRun(draft, this.runUnlockedAchievements);
    draft.unlockedAchievements = newlyUnlocked;
    if (this.gameMode === 'daily') {
      recordDailyBest(Math.round(this.score), maxWave);
    }
    this.lastRunSummary = draft;
    this.onRunComplete?.(draft);
  }

  public hasValidSave(): boolean {
    if (this.isAutomatedTest()) return false;
    return loadSaveSummary() !== null;
  }

  private buildSaveSnapshot(): SolarisSaveData | null {
    if (this.isAutomatedTest()) return null;
    if (this.gameMode !== 'standard') return null;
    if (this.playerDying || this.state === 'GAME_OVER' || this.state === 'TITLE_MENU' || this.state === 'INTRO_CUTSCENE') {
      return null;
    }
    const maxHp = Math.max(1, Math.round(this.player.maxHp));
    const hp = Math.max(1, Math.min(maxHp, Math.round(this.player.hp)));
    if (this.player.hp <= 0) return null;

    const cleanUpgrades: Record<string, number> = {};
    const keys = Object.keys(this.upgrades);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const lvl = this.upgrades[k];
      if (lvl > 0) cleanUpgrades[k] = lvl;
    }

    const data: SolarisSaveData = {
      v: 1,
      savedAt: Date.now(),
      appVersion: getAppVersion(),
      wave: Math.max(1, Math.round(this.wave)),
      score: Math.max(0, Math.round(this.score)),
      kills: Math.max(0, Math.round(this.kills)),
      maxCombo: Math.max(1, Math.round(this.maxCombo)),
      hp,
      maxHp,
      upgrades: cleanUpgrades,
      dashMaxCooldown: this.player.dashMaxCooldown,
      overdriveDuration: this.player.overdriveDuration,
      overdriveCharge: Math.max(0, Math.min(100, this.player.overdriveCharge)),
      emergencyRepairCooldownWaves: Math.max(0, Math.round(this.emergencyRepairCooldownWaves)),
      hullHealProgress: Math.max(0, Math.min(1, this.hullHealProgress)),
      emergencyRepairHeal: Math.max(3, Math.round(this.emergencyRepairHealAmount)),
      upgradeRerolls: Math.max(0, Math.min(MAX_UPGRADE_REROLLS, Math.round(this.upgradeRerolls))),
      upgradeNoRareStreak: Math.max(0, Math.round(this.upgradeNoRareStreak)),
      runTimeSec: Math.max(0, Math.round(this.runElapsedTime * 10) / 10),
      miniBossesDefeated: Math.max(0, this.runMiniBossesDefeated),
      bossesDefeated: Math.max(0, this.runBossesDefeated),
      damageTaken: Math.max(0, this.runDamageTaken),
      sparksCollected: Math.max(0, this.runSparksCollected),
      dashesUsed: Math.max(0, this.runDashesUsed),
      grazes: Math.max(0, this.runGrazes),
      shotsFired: Math.max(0, this.runShotsFired),
      shotsHit: Math.max(0, this.runShotsHit),
      rerollsUsed: Math.max(0, this.runRerollsUsed),
      upgradeRarityCounts: { ...this.runUpgradeRarityCounts },
      shipId: this.getActiveShipId(),
      skinId: this.getActiveSkinId(),
      defeatedBossKinds: Array.from(this.defeatedBossKinds),
      offeredExclusiveCards: Array.from(this.offeredExclusiveCards),
    };

    if (this.state === 'UPGRADE' && this.upgradeTier !== null && this.upgradeChoices.length > 0) {
      data.pendingUpgrade = {
        tier: this.upgradeTier,
        choices: this.upgradeChoices.slice(0, 3).map((c) => ({ id: c.id, rarity: c.rarity })),
      };
    }

    return data;
  }

  private scheduleAutoSave(): void {
    if (this.isAutomatedTest()) return;
    const snap = this.buildSaveSnapshot();
    if (!snap) return;
    scheduleSave(snap, (summary) => {
      this.onSaveChanged?.(summary);
    });
  }

  public saveGameNow(): boolean {
    if (this.isAutomatedTest()) return false;
    const snap = this.buildSaveSnapshot();
    if (!snap) return false;
    const ok = writeSaveNow(snap);
    if (ok) {
      this.onSaveChanged?.(toSaveSummary(snap));
    }
    return ok;
  }

  public clearSavedGame(): void {
    if (this.isAutomatedTest()) return;
    clearSave();
    this.onSaveChanged?.(null);
  }

  public loadSavedGame(): boolean {
    if (this.isAutomatedTest()) return false;
    const data = loadSave();
    if (!data) {
      this.onSaveChanged?.(null);
      return false;
    }

    cancelScheduledSave();
    this.audio.stopCutsceneAudio();
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;

    this.releaseAllEntities();
    this.waveSpawnQueue.length = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) this.particles[i].active = false;
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) this.shockwaves[i].active = false;
    for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) this.dashTrailPool[i].active = false;

    this.bossDeathTimer = 0;
    this.bossDeathSubIndex = 0;
    this.pendingBossClear = false;
    this.hitstopTimer = 0;
    this.resetTimeScale();
    this.shakeIntensity = 0;
    this.phaseShakeTimer = 0;
    this.damageFlashTimer = 0;
    this.repairAnimTimer = 0;
    this.repairMoteAccum = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.waveBanner = null;
    this.waveBannerTimer = 0;
    this.waveCooldown = 0;
    this.spawnTimer = 0;
    this.dashTrailSpawnAccum = 0;
    this.biomeJumpT = -1;
    this.biomeJumpPending = false;

    this.playerDying = false;
    this.playerDetonated = false;
    this.playerDeathTimer = 0;
    this.playerVentAccum = 0;
    this.playerSubBlastIndex = 0;

    this.resetRunStats();
    this.defeatedBossKinds.clear();
    if (data.defeatedBossKinds) {
      for (let i = 0; i < data.defeatedBossKinds.length; i++) {
        this.defeatedBossKinds.add(data.defeatedBossKinds[i] as BossKind);
      }
    }
    this.offeredExclusiveCards.clear();
    if (data.offeredExclusiveCards) {
      for (let i = 0; i < data.offeredExclusiveCards.length; i++) {
        this.offeredExclusiveCards.add(data.offeredExclusiveCards[i] as UpgradeId);
      }
    }
    this.wave = data.wave;
    this.runMaxWave = data.wave;
    this.score = data.score;
    this.kills = data.kills;
    this.maxCombo = data.maxCombo;
    this.runElapsedTime = data.runTimeSec ?? 0;
    this.runMiniBossesDefeated = data.miniBossesDefeated ?? 0;
    this.runBossesDefeated = data.bossesDefeated ?? 0;
    this.runDamageTaken = data.damageTaken ?? 0;
    this.runSparksCollected = data.sparksCollected ?? 0;
    this.runDashesUsed = data.dashesUsed ?? 0;
    this.runGrazes = data.grazes ?? 0;
    this.grazeComboCooldown = 0;
    this.runShotsFired = data.shotsFired ?? 0;
    this.runShotsHit = data.shotsHit ?? 0;
    this.runRerollsUsed = data.rerollsUsed ?? 0;
    if (data.upgradeRarityCounts) {
      this.runUpgradeRarityCounts.common = data.upgradeRarityCounts.common;
      this.runUpgradeRarityCounts.rare = data.upgradeRarityCounts.rare;
      this.runUpgradeRarityCounts.legendary = data.upgradeRarityCounts.legendary;
    }
    this.newRecord = false;
    this.upgrades = { ...data.upgrades };
    this.upgradesVersion += 1;
    this.emergencyRepairCooldownWaves = data.emergencyRepairCooldownWaves;
    this.emergencyRepairHealAmount = data.emergencyRepairHeal ?? 3;
    this.upgradeRerolls = data.upgradeRerolls ?? STARTING_UPGRADE_REROLLS;
    this.upgradeNoRareStreak = data.upgradeNoRareStreak ?? 0;
    this.upgradeUsedRerollThisScreen = false;
    this.upgradeRerollSeq = 0;
    this.hullHealProgress = data.hullHealProgress;

    // Restore saved ship & skin only if unlocked; otherwise fall back to SOLARIS / coral
    const savedShip: ShipId =
      data.shipId && this.hangarData.unlockedShips.includes(data.shipId)
        ? data.shipId
        : DEFAULT_SHIP_ID;
    const savedSkin: SkinId =
      data.skinId && this.hangarData.unlockedSkins.includes(data.skinId)
        ? data.skinId
        : DEFAULT_SKIN_ID;
    this.activeShipId = savedShip;
    this.activeSkinId = savedSkin;
    this.audio.preloadShotSamples(savedShip);
    this.scheduleSkinWarmQueue();
    this.applyShipBaseStats();

    const p = this.player;
    p.x = this.width / 2;
    p.y = this.height / 2;
    p.vx = 0;
    p.vy = 0;
    p.angle = -Math.PI / 2;
    p.maxHp = data.maxHp;
    p.hp = data.hp;
    p.fireTimer = 0;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.dashBufferTimer = 0;
    p.dashMaxCooldown = data.dashMaxCooldown;
    p.overdriveDuration = data.overdriveDuration;
    p.overdriveCharge = data.overdriveCharge;
    p.overdriveTimer = 0;
    p.scaleX = 1;
    p.scaleY = 1;
    p.recoil = 0;

    this.arenaZoom = this.getTargetArenaZoom();
    this.generateCombatScenery();
    this.warmActiveQualityCaches();
    this.clearAllInputs();
    this.audio.setMusicPaused(false);
    this.audio.setMusicUpgradeLow(Boolean(data.pendingUpgrade));
    this.audio.stopMenuMusic(0.6, true);
    this.audio.unlock();
    this.audio.warmUp(true);
    void this.audio.resume();

    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.resetAutoQualityWindow(now, 2000);
    this.pausedFromState = 'PLAYING';

    if (data.pendingUpgrade) {
      this.upgradeTier = data.pendingUpgrade.tier;
      this.upgradeChoices = data.pendingUpgrade.choices.map((c) => ({ id: c.id, rarity: c.rarity }));
      this.countdownTimer = 0;
      this.lastCountdownInt = 0;
      p.invulnTimer = 1.0;
      this.state = 'UPGRADE';
      this.audio.preloadMusic((data.wave + 1) % 5 === 0 ? 'boss' : 'battle');
    } else {
      this.upgradeTier = null;
      this.upgradeChoices = [];
      this.countdownTimer = 5.0;
      this.lastCountdownInt = 5;
      p.invulnTimer = 6.0;
      this.state = 'COUNTDOWN';
      this.audio.preloadMusic(data.wave % 5 === 0 ? 'boss' : 'battle');
    }

    this.onSaveChanged?.(toSaveSummary(data));
    this.emitHud();
    return true;
  }

  public returnToTitle(): void {
    this.audio.stopCutsceneAudio();
    this.state = 'TITLE_MENU';
    this.resetTimeScale();
    this.countdownTimer = 0;
    this.lastCountdownInt = 0;
    this.pausedFromState = 'PLAYING';
    this.resetAutoQualityWindow(performance.now(), 2000);
    this.playerDying = false;
    this.playerDetonated = false;
    this.hullHealProgress = 0;
    this.tutorialStep = 0;
    this.tutorialMoveDist = 0;
    this.tutorialHits = 0;
    this.gameMode = 'standard';
    this.activeModifiers = [];
    this.scoreMultiplier = 1;
    this.goldenShowerTimer = 0;
    this.biomeJumpT = -1;
    this.biomeJumpPending = false;
    this.gameplayRngFn = null;
    if (!this.isAutomatedTest()) {
      this.randFn = Math.random;
    }
    this.resetRunStats();
    this.resetRunUpgrades();
    this.cutsceneController?.reset();
    this.cutsceneStarted = false;
    this.clearAllInputs();
    this.releaseAllEntities();
    this.clearActiveBossSprite();
    this.phaseShakeTimer = 0;
    this.waveBanner = null;
    this.audio.setMusicPaused(false);
    this.audio.setMusicUpgradeLow(false);
    if (!this.isAutomatedTest()) {
      this.titleMenuMusicRequested = true;
      this.audio.playMusic('menu', 1.2);
    }
    this.emitHud();
  }

  public selectUpgradeByIndex(index: number): void {
    if (this.state !== 'UPGRADE') return;
    if (index < 0 || index >= this.upgradeChoices.length) return;
    this.selectUpgrade(this.upgradeChoices[index].id);
  }

  public rerollUpgrades(): void {
    if (this.state !== 'UPGRADE') return;
    if (this.isAutomatedTest()) return;
    if (this.upgradeTier === null) return;
    if (this.upgradeRerolls <= 0) return;

    const tier = this.upgradeTier;
    const prevIds = this.upgradeChoices.map((c) => c.id);
    this.upgradeRerolls -= 1;
    this.runRerollsUsed += 1;
    this.upgradeRerollSeq += 1;
    this.upgradeUsedRerollThisScreen = true;

    const candidates = this.collectUpgradeCandidates(tier, false);
    const bossCycle = getBossCycleForWave(this.wave);
    const pityActive = this.upgradeNoRareStreak >= PITY_SCREEN_THRESHOLD;

    const choices = rollUpgradeChoices({
      tier,
      bossCycle,
      pityActive,
      candidates,
      guaranteedIds: [],
      excludeIds: prevIds,
      upgrades: this.upgrades,
      rand: () => this.grand(),
    });

    for (let i = 0; i < choices.length; i++) {
      const def = UPGRADE_DEFS_BY_ID[choices[i].id];
      if (def.exclusiveBoss) {
        this.offeredExclusiveCards.add(choices[i].id);
      }
    }

    this.upgradeChoices = choices;
    this.audio.playUiClick('secondary');
    this.emitHud();
    this.scheduleAutoSave();
  }

  public selectUpgrade(id: UpgradeId): void {
    if (this.state !== 'UPGRADE') return;
    let choice: UpgradeChoice | null = null;
    for (let i = 0; i < this.upgradeChoices.length; i++) {
      if (this.upgradeChoices[i].id === id) {
        choice = this.upgradeChoices[i];
        break;
      }
    }
    if (!choice) return;

    const def = UPGRADE_DEFS_BY_ID[id];
    const rarity = choice.rarity;
    const currentLevel = this.upgrades[id] ?? 0;
    const levelGain = computeLevelGainForChoice(def, currentLevel, rarity);
    const nextLevel = Math.min(def.maxLevel, currentLevel + levelGain);

    // Pity streak updates once when finishing this upgrade screen (rerolls share the same screen)
    if (hasRareOrLegendary(this.upgradeChoices)) {
      this.upgradeNoRareStreak = 0;
    } else {
      this.upgradeNoRareStreak += 1;
    }

    if (!this.isAutomatedTest()) {
      this.runUpgradeRarityCounts[rarity] += 1;
      if (rarity === 'legendary') {
        this.tryUnlockMidRunAchievement('legendaryLuck');
      }
      if (this.upgradeUsedRerollThisScreen && rarity === 'rare') {
        this.tryUnlockMidRunAchievement('strategist');
      }
    }
    this.upgradeUsedRerollThisScreen = false;

    const p = this.player;
    this.upgrades = { ...this.upgrades, [id]: nextLevel };
    this.upgradesVersion += 1;

    switch (id) {
      case 'hull1': {
        const hpDelta = computeHullMaxHpDelta('hull1', rarity, levelGain);
        p.maxHp += hpDelta;
        p.hp = Math.min(p.maxHp, p.hp + hpDelta);
        this.audio.playHullPressurize(p.hp >= p.maxHp);
        break;
      }
      case 'hull2': {
        const hpDelta = computeHullMaxHpDelta('hull2', rarity, levelGain);
        p.maxHp += hpDelta;
        p.hp = p.maxHp;
        this.hullHealProgress = 0;
        this.audio.playHullPressurize(true);
        break;
      }
      case 'emergencyRepair':
        this.emergencyRepairHealAmount = Math.max(
          this.emergencyRepairHealAmount,
          computeEmergencyRepairHeal(rarity)
        );
        this.audio.playHullPressurize(p.hp >= p.maxHp);
        break;
      case 'dashCooldown':
        p.dashMaxCooldown = this.computeDashMaxCooldown();
        p.dashCooldown = Math.min(p.dashCooldown, p.dashMaxCooldown);
        this.audio.playUiClick('primary');
        break;
      case 'overdrivePlus':
        p.overdriveDuration = this.computeOverdriveDuration();
        this.audio.playUiClick('primary');
        break;
      case 'sentinelBastion': {
        const maxDelta = computeHullMaxHpDelta('sentinelBastion', rarity, levelGain);
        const healAmt = computeSentinelRepairHeal(rarity);
        p.maxHp += maxDelta;
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        this.audio.playHullPressurize(p.hp >= p.maxHp);
        break;
      }
      case 'reaperCore':
        p.dashMaxCooldown = this.computeDashMaxCooldown();
        p.dashCooldown = Math.min(p.dashCooldown, p.dashMaxCooldown);
        this.audio.playUiClick('primary');
        break;
      case 'eclipseSingularity':
        p.overdriveDuration = this.computeOverdriveDuration();
        this.audio.playUiClick('primary');
        break;
      default:
        this.audio.playUiClick('primary');
        break;
    }

    this.upgradeChoices = [];
    this.upgradeTier = null;
    this.state = 'PLAYING';
    const now = performance.now();
    this.lastTime = now;
    this.resetAutoQualityWindow(now, 2000);
    this.clearAllInputs();
    this.spawnShockwave(p.x, p.y, 150, PALETTE.brass, 2.2, 0.4, true);
    const nextWave = this.gameMode === 'bossRush' ? this.wave + 5 : this.wave + 1;
    this.prepareWave(nextWave);
    this.emitHud();
  }

  public debugJumpToWave(waveNum: number): void {
    if (!import.meta.env.DEV) return;
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED' && this.state !== 'UPGRADE') return;
    this.playerDying = false;
    this.playerDetonated = false;
    this.bossDeathTimer = 0;
    this.bossDeathSubIndex = 0;
    this.pendingBossClear = false;
    this.upgradeChoices = [];
    this.upgradeTier = null;
    this.upgradeUsedRerollThisScreen = false;
    this.waveCooldown = 0;
    this.phaseShakeTimer = 0;
    this.state = 'PLAYING';
    this.releaseAllEntities();
    this.waveSpawnQueue.length = 0;
    this.wave = Math.max(1, Math.floor(waveNum));
    this.arenaZoom = this.getTargetArenaZoom();
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 1.0);
    this.prepareWave(this.wave);
    this.emitHud();
  }

  private applyDeterministicBenchmarkUpgrade(tier: UpgradeTier): void {
    const candidates = this.upgradeCandidateScratch;
    candidates.length = 0;
    for (let i = 0; i < UPGRADE_CATALOG.length; i++) {
      const def = UPGRADE_CATALOG[i];
      if (def.tier !== tier) continue;
      if (def.exclusiveBoss) continue;
      if (this.getUpgradeLevel(def.id) >= def.maxLevel) continue;
      if (tier === 'superior' && def.id === 'hull2') continue;
      candidates.push(def.id);
    }
    if (candidates.length === 0) return;
    // Benchmark: always pick the first valid card automatically, without using rerolls
    const picked = candidates[0];
    const nextLevel = (this.upgrades[picked] ?? 0) + 1;
    this.upgrades = { ...this.upgrades, [picked]: nextLevel };
    this.upgradesVersion += 1;
    const p = this.player;
    if (picked === 'hull1') {
      p.maxHp += 1;
      p.hp = Math.min(p.maxHp, p.hp + 1);
    } else if (picked === 'dashCooldown') {
      p.dashMaxCooldown = this.computeDashMaxCooldown();
      p.dashCooldown = Math.min(p.dashCooldown, p.dashMaxCooldown);
    } else if (picked === 'overdrivePlus') {
      p.overdriveDuration = this.computeOverdriveDuration();
    }
    this.emitHud();
  }

  private collectUpgradeCandidates(tier: UpgradeTier, includeHull2AsGuaranteed: boolean): UpgradeId[] {
    const list: UpgradeId[] = [];
    for (let i = 0; i < UPGRADE_CATALOG.length; i++) {
      const def = UPGRADE_CATALOG[i];
      if (def.tier !== tier) continue;
      if (this.getUpgradeLevel(def.id) >= def.maxLevel) continue;
      if (includeHull2AsGuaranteed && tier === 'superior' && def.id === 'hull2') continue;
      if (def.exclusiveBoss) {
        if (
          !this.defeatedBossKinds.has(def.exclusiveBoss) ||
          this.offeredExclusiveCards.has(def.id)
        ) {
          continue;
        }
        if (includeHull2AsGuaranteed && def.exclusiveBoss === this.bossDeathKind) {
          continue;
        }
      }
      list.push(def.id);
    }
    return list;
  }

  private enterUpgradeSelection(tier: UpgradeTier): void {
    if (this.isAutomatedTest()) {
      this.applyDeterministicBenchmarkUpgrade(tier);
      return;
    }
    if (this.playerDying || this.player.hp <= 0 || this.state === 'GAME_OVER') {
      return;
    }
    let justDefeatedExclusive: UpgradeId | null = null;
    for (let i = 0; i < UPGRADE_CATALOG.length; i++) {
      const def = UPGRADE_CATALOG[i];
      if (def.tier !== tier || !def.exclusiveBoss) continue;
      if (this.getUpgradeLevel(def.id) >= def.maxLevel) continue;
      if (
        def.exclusiveBoss === this.bossDeathKind &&
        this.defeatedBossKinds.has(def.exclusiveBoss) &&
        !this.offeredExclusiveCards.has(def.id)
      ) {
        justDefeatedExclusive = def.id;
        break;
      }
    }

    const candidates = this.collectUpgradeCandidates(tier, true);
    const guaranteedIds: UpgradeId[] = [];
    if (tier === 'superior' && this.getUpgradeLevel('hull2') < 5) {
      guaranteedIds.push('hull2');
    }
    if (justDefeatedExclusive) {
      guaranteedIds.push(justDefeatedExclusive);
    }

    const bossCycle = getBossCycleForWave(this.wave);
    const pityActive = this.upgradeNoRareStreak >= PITY_SCREEN_THRESHOLD;

    const choices = rollUpgradeChoices({
      tier,
      bossCycle,
      pityActive,
      candidates,
      guaranteedIds,
      upgrades: this.upgrades,
      rand: () => this.grand(),
    });

    // Mark exclusive boss cards as offered so each appears at most once per run
    for (let i = 0; i < choices.length; i++) {
      const def = UPGRADE_DEFS_BY_ID[choices[i].id];
      if (def.exclusiveBoss) {
        this.offeredExclusiveCards.add(choices[i].id);
      }
    }

    this.upgradeTier = tier;
    this.upgradeChoices = choices;
    this.upgradeUsedRerollThisScreen = false;
    this.upgradeRerollSeq += 1;
    this.state = 'UPGRADE';
    this.audio.setMusicUpgradeLow(true);
    const upcomingWave = this.gameMode === 'bossRush' ? this.wave + 5 : this.wave + 1;
    this.audio.preloadMusic(upcomingWave % 5 === 0 ? 'boss' : 'battle');
    this.resetTimeScale();
    this.clearAllInputs();
    this.resetAutoQualityWindow(performance.now(), 2000);
    this.emitHud();
    this.scheduleAutoSave();
  }

  private releaseAllEntities(): void {
    while (this.enemies.length > 0) {
      this.freeEnemies.push(this.enemies.pop()!);
    }
    while (this.bullets.length > 0) {
      this.freeBullets.push(this.bullets.pop()!);
    }
    while (this.sparks.length > 0) {
      this.freeSparks.push(this.sparks.pop()!);
    }
    while (this.floatingTexts.length > 0) {
      this.freeFloatingTexts.push(this.floatingTexts.pop()!);
    }
    for (let i = 0; i < GRAZE_GLOW_POOL_SIZE; i++) {
      this.grazeGlows[i].active = false;
    }
    this.clearChainQueue();
  }

  private releaseEnemyAt(index: number): void {
    if (index < 0 || index >= this.enemies.length) return;
    const lastIdx = this.enemies.length - 1;
    const removed = this.enemies[index];
    if (index !== lastIdx) {
      this.enemies[index] = this.enemies[lastIdx];
    }
    this.enemies.pop();
    if (removed) this.freeEnemies.push(removed);
  }

  private releaseBulletAt(index: number): void {
    if (index < 0 || index >= this.bullets.length) return;
    const lastIdx = this.bullets.length - 1;
    const removed = this.bullets[index];
    if (index !== lastIdx) {
      this.bullets[index] = this.bullets[lastIdx];
    }
    this.bullets.pop();
    if (removed) this.freeBullets.push(removed);
  }

  private releaseSparkAt(index: number): void {
    if (index < 0 || index >= this.sparks.length) return;
    const lastIdx = this.sparks.length - 1;
    const removed = this.sparks[index];
    if (index !== lastIdx) {
      this.sparks[index] = this.sparks[lastIdx];
    }
    this.sparks.pop();
    if (removed) this.freeSparks.push(removed);
  }

  private releaseFloatingTextAt(index: number): void {
    if (index < 0 || index >= this.floatingTexts.length) return;
    const lastIdx = this.floatingTexts.length - 1;
    const removed = this.floatingTexts[index];
    if (index !== lastIdx) {
      this.floatingTexts[index] = this.floatingTexts[lastIdx];
    }
    this.floatingTexts.pop();
    if (removed) this.freeFloatingTexts.push(removed);
  }

  private spawnBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    fromPlayer: boolean,
    life: number,
    color: string,
    pierceLeft = 0,
    sourceType?: EnemyType,
    isSideShot = false
  ): void {
    const b = this.freeBullets.pop();
    if (!b) return;
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.radius = radius;
    b.damage = damage;
    b.fromPlayer = fromPlayer;
    b.life = life;
    b.color = color;
    b.pierceLeft = pierceLeft;
    b.lastHitEnemyId = 0;
    b.prevHitEnemyId = 0;
    b.sourceType = sourceType;
    b.isSideShot = isSideShot;
    b.grazed = false;
    if (fromPlayer && !this.isAutomatedTest()) {
      this.runShotsFired += 1;
    }
    this.bullets.push(b);
  }

  private spawnSpark(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    value: number,
    kind: 'overdrive' | 'repair' = 'overdrive'
  ): void {
    const cap =
      this.effectiveQuality === 'low'
        ? Math.floor(SPARK_POOL_SIZE * 0.4)
        : this.effectiveQuality === 'medium'
          ? Math.floor(SPARK_POOL_SIZE * 0.7)
          : SPARK_POOL_SIZE;
    let s: Spark | undefined;
    if (this.sparks.length >= cap) {
      let recycleIdx = -1;
      let lowestLife = Number.POSITIVE_INFINITY;
      for (let i = 0; i < this.sparks.length; i++) {
        const cand = this.sparks[i];
        if (cand.kind === 'overdrive' && cand.life < lowestLife) {
          lowestLife = cand.life;
          recycleIdx = i;
        }
      }
      if (recycleIdx === -1) {
        if (kind !== 'repair' || this.sparks.length === 0) return;
        recycleIdx = 0;
      }
      s = this.sparks[recycleIdx];
    } else {
      s = this.freeSparks.pop();
      if (!s) return;
      this.sparks.push(s);
    }
    s.x = x;
    s.y = y;
    s.vx = vx;
    s.vy = vy;
    s.life = life;
    s.value = value;
    s.kind = kind;
  }

  private spawnFloatingText(x: number, y: number, vy: number, text: string, color: string, maxLife: number): void {
    const cap =
      this.effectiveQuality === 'low'
        ? Math.floor(FLOATING_TEXT_POOL_SIZE * 0.4)
        : this.effectiveQuality === 'medium'
          ? Math.floor(FLOATING_TEXT_POOL_SIZE * 0.7)
          : FLOATING_TEXT_POOL_SIZE;
    let ft: FloatingText | undefined;
    if (this.floatingTexts.length >= cap) {
      if (this.floatingTexts.length === 0) return;
      let recycleIdx = 0;
      let lowestLife = this.floatingTexts[0].life;
      for (let i = 1; i < this.floatingTexts.length; i++) {
        if (this.floatingTexts[i].life < lowestLife) {
          lowestLife = this.floatingTexts[i].life;
          recycleIdx = i;
        }
      }
      ft = this.floatingTexts[recycleIdx];
    } else {
      ft = this.freeFloatingTexts.pop();
      if (!ft) return;
      this.floatingTexts.push(ft);
    }
    ft.x = x;
    ft.y = y;
    ft.vy = vy;
    ft.text = text;
    ft.color = color;
    ft.life = maxLife;
    ft.maxLife = maxLife;
  }

  public triggerDash(): void {
    if (this.state !== 'PLAYING' || this.playerDying) return;
    this.audio.unlock();
    this.player.dashBufferTimer = 0.16;
  }

  public getState(): GameState {
    return this.state;
  }

  private clearAllInputs(): void {
    this.heldInputs.clear();
    this.moveTouch = null;
    this.aimTouch = null;
  }

  public setInputSuspended(suspended: boolean): void {
    this.inputSuspended = suspended;
    if (suspended) {
      this.clearAllInputs();
    }
  }

  public setLanguage(lang: Lang): void {
    if (this.lang === lang) return;
    this.lang = lang;
    if (this.waveBanner !== null && this.waveBannerTimer > 0) {
      this.waveBanner = this.formatWaveBanner(this.wave);
      this.emitHud();
    }
  }

  private formatWaveBanner(waveNum: number): string {
    if (waveNum % 5 === 0) {
      const kind = getBossKindForWave(waveNum);
      const bossName = translate(this.lang, BOSS_NAME_KEYS[kind]);
      const tagline = BOSS_TAGLINES[kind][this.lang];
      const prefix =
        this.gameMode === 'bossRush'
          ? `BOSS RUSH · ${Math.max(1, Math.floor(waveNum / 5))} · `
          : this.gameMode === 'daily'
            ? `${translate(this.lang, 'modes.daily').toUpperCase()} · `
            : '';
      return `${prefix}${bossName.toUpperCase()}\n${tagline}`;
    }
    const base =
      waveNum === 10
        ? translate(this.lang, 'wave.expandedZone', { wave: 10 })
        : waveNum === 11
          ? `${translate(this.lang, 'hud.wave', { wave: 11 })} · ${translate(this.lang, 'wave.newSentinels')}`
          : translate(this.lang, 'hud.wave', { wave: waveNum });
    return this.gameMode === 'daily'
      ? `${translate(this.lang, 'modes.daily').toUpperCase()} · ${base}`
      : base;
  }

  private matchesSlot(code: string, slot: KeyBindingSlot): boolean {
    return code !== '' && (slot.primary === code || slot.secondary === code);
  }

  private isSlotHeld(slot: KeyBindingSlot): boolean {
    return (
      (slot.primary !== '' && this.heldInputs.has(slot.primary)) ||
      (slot.secondary !== '' && this.heldInputs.has(slot.secondary))
    );
  }

  private getStickRadius(): number {
    return this.stickBaseRadius * this.mobileControls.stickScale;
  }

  private vibrate(pattern: number | number[]): void {
    if (this.isAutomatedTest()) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported vibration
    }
  }

  public setRotated90(rotated: boolean): void {
    if (this.rotated90 === rotated) return;
    this.rotated90 = rotated;
    this.clearAllInputs();
    this.resize();
  }

  public setGameplaySettings(settings: GameplaySettings): void {
    this.screenShakeScale = Math.max(0, Math.min(1, settings.screenShake));
    this.showOffscreenIndicators = settings.offscreenIndicators;
    if (settings.mobileControls) {
      this.mobileControls = {
        movePos: { ...settings.mobileControls.movePos },
        aimPos: { ...settings.mobileControls.aimPos },
        dashPos: { ...settings.mobileControls.dashPos },
        stickScale: Math.max(0.65, Math.min(1.45, settings.mobileControls.stickScale)),
        dashScale: Math.max(0.75, Math.min(1.45, settings.mobileControls.dashScale)),
        fixedSticks: Boolean(settings.mobileControls.fixedSticks),
        opacity: Math.max(0.35, Math.min(1, settings.mobileControls.opacity)),
      };
    }
    if (settings.keyboardControls) {
      this.keyboardControls = {
        moveUp: { ...settings.keyboardControls.moveUp },
        moveDown: { ...settings.keyboardControls.moveDown },
        moveLeft: { ...settings.keyboardControls.moveLeft },
        moveRight: { ...settings.keyboardControls.moveRight },
        shoot: { ...settings.keyboardControls.shoot },
        dash: { ...settings.keyboardControls.dash },
        pause: { ...settings.keyboardControls.pause },
        mute: { ...settings.keyboardControls.mute },
      };
    }
    if (settings.graphics) {
      if (this.benchmarkActive) {
        this.benchmarkSavedGraphics = { ...settings.graphics };
        this.benchmarkSavedEffectiveQuality =
          settings.graphics.quality === 'auto' ? 'medium' : settings.graphics.quality;
        return;
      }
      if (this.isolationActive) {
        this.isolationSavedGraphics = { ...settings.graphics };
        this.isolationSavedEffectiveQuality =
          settings.graphics.quality === 'auto' ? 'medium' : settings.graphics.quality;
        return;
      }
      if (this.diagnosticActive) {
        this.diagnosticSavedGraphics = { ...settings.graphics };
        this.diagnosticSavedEffectiveQuality =
          settings.graphics.quality === 'auto' ? 'medium' : settings.graphics.quality;
        return;
      }
      const wasShowingFps = this.graphics.showFps;
      const prevQualitySetting = this.graphics.quality;
      const prevEffective = this.effectiveQuality;
      this.graphics = { ...settings.graphics };

      if (this.graphics.quality === 'auto') {
        if (prevQualitySetting !== 'auto') {
          this.effectiveQuality = 'medium';
          this.pendingAutoQuality = null;
          this.resetAutoQualityWindow(performance.now(), 2000);
        }
      } else {
        this.effectiveQuality = this.graphics.quality;
        this.pendingAutoQuality = null;
        this.resetAutoQualityWindow(performance.now(), 0);
      }

      if (this.effectiveQuality !== prevEffective) {
        this.profFrameMarkers |= MARKER_QUALITY;
        this.pruneCachesForQuality(false);
        this.resize();
        this.onEffectiveQualityChange?.(this.effectiveQuality, false);
      }

      if (!wasShowingFps && this.graphics.showFps) {
        this.resetFpsStats(performance.now());
      }
    }
  }

  public setDebugProfiling(enabled: boolean): void {
    if (this.debugProfilingEnabled === enabled) return;
    this.debugProfilingEnabled = enabled;
    this.resetFpsStats(performance.now());
    this.profPendingMask = 0;
    if (!enabled) {
      this.profEventHistory.length = 0;
      this.profSpikeHistory.length = 0;
    }
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      (window as unknown as { __solarisEngine?: SolarisEngine }).__solarisEngine = enabled
        ? this
        : undefined;
    }
  }

  private toCanvasCoords(
    clientX: number,
    clientY: number,
    rect: DOMRect
  ): { x: number; y: number } {
    if (this.rotated90) {
      const rx = clientX - rect.left;
      const ry = clientY - rect.top;
      this.pointerScratch.x = rect.height > 0 ? (ry / rect.height) * this.width : ry;
      this.pointerScratch.y =
        rect.width > 0 ? this.height - (rx / rect.width) * this.height : this.height - rx;
      return this.pointerScratch;
    }
    this.pointerScratch.x = clientX - rect.left;
    this.pointerScratch.y = clientY - rect.top;
    return this.pointerScratch;
  }

  private ensureBgCache(w: number, h: number): HTMLCanvasElement {
    const safeW = Math.max(1, Math.floor(w));
    const safeH = Math.max(1, Math.floor(h));
    if (!this.bgCacheCanvas || this.bgCacheW !== safeW || this.bgCacheH !== safeH) {
      this.profFrameMarkers |= MARKER_BG_CACHE;
      const canvas = this.bgCacheCanvas ?? document.createElement('canvas');
      canvas.width = safeW;
      canvas.height = safeH;
      const bctx = canvas.getContext('2d', { alpha: false });
      if (bctx) {
        const bgGrad = bctx.createRadialGradient(
          safeW * 0.5,
          safeH * 0.55,
          30,
          safeW * 0.5,
          safeH * 0.5,
          Math.max(safeW, safeH) * 0.78
        );
        bgGrad.addColorStop(0, PALETTE.bgRadial);
        bgGrad.addColorStop(1, PALETTE.bgDeep);
        bctx.fillStyle = bgGrad;
        bctx.fillRect(0, 0, safeW, safeH);
      }
      this.bgCacheCanvas = canvas;
      this.bgCacheW = safeW;
      this.bgCacheH = safeH;
    }
    return this.bgCacheCanvas;
  }

  private rebuildNebulaCache(w: number, h: number): void {
    this.profFrameMarkers |= MARKER_NEBULA_CACHE;
    if (w <= 0 || h <= 0 || this.effectiveQuality === 'low' || this.combatNebula.lobes.length === 0) {
      this.nebulaCache = null;
      return;
    }
    const maxDim = Math.max(w, h);
    const neb = this.combatNebula;
    const nebBaseR = maxDim * neb.scale;
    const lobeStep = this.effectiveQuality === 'medium' ? 2 : 1;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < neb.lobes.length; i += lobeStep) {
      const lobe = neb.lobes[i];
      const lx = lobe.dx * nebBaseR;
      const ly = lobe.dy * nebBaseR;
      const lrX = lobe.rx * nebBaseR;
      const lrY = lobe.ry * nebBaseR;
      const cosR = Math.cos(lobe.rot);
      const sinR = Math.sin(lobe.rot);
      const halfW = Math.hypot(lrX * cosR, lrY * sinR);
      const halfH = Math.hypot(lrX * sinR, lrY * cosR);
      if (lx - halfW < minX) minX = lx - halfW;
      if (lx + halfW > maxX) maxX = lx + halfW;
      if (ly - halfH < minY) minY = ly - halfH;
      if (ly + halfH > maxY) maxY = ly + halfH;
    }

    if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
      this.nebulaCache = null;
      return;
    }

    const pad = 2;
    minX = Math.floor(minX - pad);
    minY = Math.floor(minY - pad);
    maxX = Math.ceil(maxX + pad);
    maxY = Math.ceil(maxY + pad);

    const boxW = Math.max(4, maxX - minX);
    const boxH = Math.max(4, maxY - minY);
    const cacheW = Math.max(2, Math.ceil(boxW * 0.5));
    const cacheH = Math.max(2, Math.ceil(boxH * 0.5));

    const canvas = this.nebulaCache?.canvas ?? document.createElement('canvas');
    canvas.width = cacheW;
    canvas.height = cacheH;
    const nctx = canvas.getContext('2d');
    if (nctx) {
      nctx.clearRect(0, 0, cacheW, cacheH);
      nctx.save();
      nctx.scale(cacheW / boxW, cacheH / boxH);
      nctx.translate(-minX, -minY);
      nctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < neb.lobes.length; i += lobeStep) {
        const lobe = neb.lobes[i];
        const rgb =
          lobe.colorIdx === 0 ? neb.coreRgb : lobe.colorIdx === 1 ? neb.midRgb : neb.accentRgb;
        const lx = lobe.dx * nebBaseR;
        const ly = lobe.dy * nebBaseR;
        const lrX = lobe.rx * nebBaseR;
        const lrY = lobe.ry * nebBaseR;

        nctx.save();
        nctx.translate(lx, ly);
        nctx.rotate(lobe.rot);
        nctx.scale(1, lrY / lrX);
        const nGrad = nctx.createRadialGradient(0, 0, lrX * 0.04, 0, 0, lrX);
        nGrad.addColorStop(0, `rgba(${rgb}, ${Math.min(1, lobe.alpha * 1.28).toFixed(3)})`);
        nGrad.addColorStop(0.42, `rgba(${rgb}, ${Math.min(1, lobe.alpha * 0.68).toFixed(3)})`);
        nGrad.addColorStop(1, `rgba(${rgb}, 0)`);
        nctx.fillStyle = nGrad;
        nctx.beginPath();
        nctx.arc(0, 0, lrX, 0, Math.PI * 2);
        nctx.fill();
        nctx.restore();
      }
      nctx.restore();
    }

    this.nebulaCache = {
      canvas,
      offsetX: minX,
      offsetY: minY,
      width: boxW,
      height: boxH,
      maxDim,
      quality: this.effectiveQuality,
    };
  }

  private getGlowSprite(color: string, radius: number): HTMLCanvasElement {
    const safeR = Number.isFinite(radius) ? Math.max(1, radius) : 8;
    const bucketIdx = Math.min(16, Math.max(1, Math.ceil(safeR / 8)));
    const texR = bucketIdx * 8;
    let buckets = this.glowSpriteCache.get(color);
    const cached = buckets?.[bucketIdx];
    if (cached) return cached;
    this.profFrameMarkers |= MARKER_GLOW_SPRITE;

    let rgb = '232, 184, 75';
    const trimmed = color.trim();
    if (trimmed.startsWith('#') && trimmed.length >= 7) {
      const r = parseInt(trimmed.slice(1, 3), 16);
      const g = parseInt(trimmed.slice(3, 5), 16);
      const b = parseInt(trimmed.slice(5, 7), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        rgb = `${r}, ${g}, ${b}`;
      }
    } else if (trimmed.startsWith('rgb')) {
      const match = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (match) {
        rgb = `${match[1]}, ${match[2]}, ${match[3]}`;
      }
    } else if (trimmed.includes(',')) {
      rgb = trimmed;
    }

    const size = texR * 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const gctx = canvas.getContext('2d');
    if (gctx) {
      const innerR = Math.max(1, texR * 0.08);
      const grad = gctx.createRadialGradient(texR, texR, innerR, texR, texR, texR);
      grad.addColorStop(0, `rgba(${rgb}, 1)`);
      grad.addColorStop(0.52, `rgba(${rgb}, 0.44)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    }

    if (this.glowSpriteCacheCount < 160) {
      if (!buckets) {
        buckets = new Array<HTMLCanvasElement | undefined>(17);
        this.glowSpriteCache.set(color, buckets);
      }
      buckets[bucketIdx] = canvas;
      this.glowSpriteCacheCount += 1;
    }
    return canvas;
  }

  private ensureCutsceneBeamSprites(): HTMLCanvasElement[] {
    if (this.cutsceneBeamSprites) return this.cutsceneBeamSprites;
    const rgbs = [
      '216, 110, 245',
      '240, 82, 118',
      '246, 198, 96',
      '104, 214, 220',
      '244, 232, 255',
    ];
    const sprites: HTMLCanvasElement[] = [];
    for (let i = 0; i < rgbs.length; i++) {
      const rgb = rgbs[i];
      const cw = 256;
      const ch = 64;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const bctx = canvas.getContext('2d');
      if (bctx) {
        const grad = bctx.createLinearGradient(0, 0, cw, 0);
        grad.addColorStop(0, 'rgba(255, 252, 245, 0.32)');
        grad.addColorStop(0.45, `rgba(${rgb}, 0.24)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        bctx.fillStyle = grad;
        bctx.beginPath();
        bctx.moveTo(0, ch * 0.5);
        bctx.lineTo(cw, 0);
        bctx.lineTo(cw, ch);
        bctx.closePath();
        bctx.fill();
      }
      sprites.push(canvas);
    }
    this.cutsceneBeamSprites = sprites;
    return sprites;
  }

  private ensureCutsceneRingSprites(): HTMLCanvasElement[] {
    if (this.cutsceneRingSprites) return this.cutsceneRingSprites;
    const rgbs = ['210, 96, 245', '245, 185, 92', '235, 78, 112'];
    const sprites: HTMLCanvasElement[] = [];
    for (let i = 0; i < rgbs.length; i++) {
      const rgb = rgbs[i];
      const size = 256;
      const half = size * 0.5;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const rctx = canvas.getContext('2d');
      if (rctx) {
        const grad = rctx.createRadialGradient(half, half, half * 0.72, half, half, half);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.55, `rgba(${rgb}, 0.24)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        rctx.fillStyle = grad;
        rctx.fillRect(0, 0, size, size);
      }
      sprites.push(canvas);
    }
    this.cutsceneRingSprites = sprites;
    return sprites;
  }

  private ensureSceneryBodyCache(
    index: number,
    body: (typeof this.sceneryBodies)[number],
    br: number
  ) {
    const resScale = Math.min(2, Math.max(1, this.dpr));
    const quality = this.effectiveQuality;
    const existing = this.sceneryBodyCaches[index];
    if (
      existing &&
      Math.abs(existing.br - br) < 0.25 &&
      existing.dpr === resScale
    ) {
      return existing;
    }
    this.profFrameMarkers |= MARKER_SCENERY_CACHE;

    if (body.kind === 'star_body') {
      const coronaR = br * 2.35;
      const halfSize = Math.ceil(coronaR) + 2;
      const size = halfSize * 2;
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const sctx = canvas.getContext('2d');
      if (sctx) {
        sctx.clearRect(0, 0, canvas.width, canvas.height);
        sctx.save();
        sctx.scale(resScale, resScale);
        sctx.translate(halfSize, halfSize);

        const halo = sctx.createRadialGradient(0, 0, br * 0.12, 0, 0, coronaR);
        halo.addColorStop(0, body.coreHex);
        halo.addColorStop(0.24, `rgba(${body.coronaRgb}, 0.72)`);
        halo.addColorStop(0.55, `rgba(${body.coronaRgb}, 0.22)`);
        halo.addColorStop(1, `rgba(${body.coronaRgb}, 0)`);
        sctx.fillStyle = halo;
        sctx.beginPath();
        sctx.arc(0, 0, coronaR, 0, Math.PI * 2);
        sctx.fill();

        sctx.rotate(body.rayAngle);
        sctx.fillStyle = `rgba(${body.coronaRgb}, 0.48)`;
        for (let r = 0; r < 2; r++) {
          sctx.rotate(Math.PI * 0.5);
          sctx.beginPath();
          sctx.ellipse(0, 0, coronaR * 0.92, Math.max(1.2, br * 0.09), 0, 0, Math.PI * 2);
          sctx.fill();
        }

        sctx.fillStyle = body.coreHex;
        sctx.beginPath();
        sctx.arc(0, 0, br * 0.42, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      this.sceneryBodyCaches[index] = entry;
      return entry;
    }

    if (body.kind === 'moon') {
      const halfSize = Math.ceil(br) + 2;
      const size = halfSize * 2;
      const lx = Math.cos(body.lightAngle);
      const ly = Math.sin(body.lightAngle);
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const mctx = canvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, canvas.width, canvas.height);
        mctx.save();
        mctx.scale(resScale, resScale);
        mctx.translate(halfSize, halfSize);
        mctx.beginPath();
        mctx.arc(0, 0, br, 0, Math.PI * 2);
        mctx.clip();

        const moonGrad = mctx.createRadialGradient(
          lx * br * 0.42,
          ly * br * 0.42,
          br * 0.06,
          -lx * br * 0.25,
          -ly * br * 0.25,
          br * 1.32
        );
        moonGrad.addColorStop(0, body.litHex);
        moonGrad.addColorStop(0.5, body.midHex);
        moonGrad.addColorStop(0.88, body.darkHex);
        moonGrad.addColorStop(1, '#060A13');
        mctx.fillStyle = moonGrad;
        mctx.fillRect(-br - 1, -br - 1, br * 2 + 2, br * 2 + 2);

        for (let c = 0; c < body.craters.length; c++) {
          const cr = body.craters[c];
          const cx0 = cr.dx * br;
          const cy0 = cr.dy * br;
          const cRad = cr.r * br;
          mctx.fillStyle = 'rgba(7, 11, 20, 0.26)';
          mctx.beginPath();
          mctx.arc(cx0, cy0, cRad, 0, Math.PI * 2);
          mctx.fill();
          mctx.strokeStyle = `rgba(${body.rimRgb}, 0.22)`;
          mctx.lineWidth = 0.8;
          mctx.beginPath();
          mctx.arc(cx0, cy0, cRad, body.lightAngle - 1.1, body.lightAngle + 1.1);
          mctx.stroke();
        }

        const mNight = mctx.createRadialGradient(
          lx * br * 0.55,
          ly * br * 0.55,
          br * 0.3,
          0,
          0,
          br * 1.04
        );
        mNight.addColorStop(0, 'rgba(7, 11, 20, 0)');
        mNight.addColorStop(0.76, 'rgba(7, 11, 20, 0.42)');
        mNight.addColorStop(1, 'rgba(7, 11, 20, 0.84)');
        mctx.fillStyle = mNight;
        mctx.fillRect(-br - 1, -br - 1, br * 2 + 2, br * 2 + 2);
        mctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      this.sceneryBodyCaches[index] = entry;
      return entry;
    }

    if (body.kind === 'planet') {
      const plR = br;
      const halfSize = Math.ceil(body.hasRings ? plR * 2.15 : plR * 1.52) + 2;
      const size = halfSize * 2;
      const lx = Math.cos(body.lightAngle);
      const ly = Math.sin(body.lightAngle);
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const pctx = canvas.getContext('2d');
      if (pctx) {
        pctx.clearRect(0, 0, canvas.width, canvas.height);
        pctx.save();
        pctx.scale(resScale, resScale);
        pctx.translate(halfSize, halfSize);

        const atmoHalo = pctx.createRadialGradient(
          lx * plR * 0.28,
          ly * plR * 0.28,
          plR * 0.85,
          0,
          0,
          plR * 1.48
        );
        atmoHalo.addColorStop(0, `rgba(${body.rimRgb}, 0.22)`);
        atmoHalo.addColorStop(0.55, `rgba(${body.rimRgb}, 0.07)`);
        atmoHalo.addColorStop(1, `rgba(${body.rimRgb}, 0)`);
        pctx.fillStyle = atmoHalo;
        pctx.beginPath();
        pctx.arc(0, 0, plR * 1.48, 0, Math.PI * 2);
        pctx.fill();

        if (body.hasRings) {
          pctx.save();
          pctx.rotate(body.ringTilt);
          pctx.strokeStyle = `rgba(${body.rimRgb}, 0.28)`;
          pctx.lineWidth = Math.max(2.2, plR * 0.14);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 2.05, plR * 0.46, 0, Math.PI, Math.PI * 2);
          pctx.stroke();
          pctx.strokeStyle = `rgba(${body.bandRgb}, 0.14)`;
          pctx.lineWidth = Math.max(1.2, plR * 0.06);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 1.72, plR * 0.38, 0, Math.PI, Math.PI * 2);
          pctx.stroke();
          pctx.restore();
        }

        pctx.save();
        pctx.beginPath();
        pctx.arc(0, 0, plR, 0, Math.PI * 2);
        pctx.clip();

        const sphereGrad = pctx.createRadialGradient(
          lx * plR * 0.45,
          ly * plR * 0.45,
          plR * 0.08,
          -lx * plR * 0.25,
          -ly * plR * 0.25,
          plR * 1.38
        );
        sphereGrad.addColorStop(0, body.litHex);
        sphereGrad.addColorStop(0.46, body.midHex);
        sphereGrad.addColorStop(0.86, body.darkHex);
        sphereGrad.addColorStop(1, '#070B14');
        pctx.fillStyle = sphereGrad;
        pctx.fillRect(-plR - 2, -plR - 2, plR * 2 + 4, plR * 2 + 4);

        pctx.save();
        pctx.rotate(body.ringTilt * 0.65);
        pctx.fillStyle = `rgba(${body.bandRgb}, 0.11)`;
        pctx.fillRect(-plR * 1.1, -plR * 0.38, plR * 2.2, plR * 0.14);
        pctx.fillStyle = `rgba(${body.bandRgb}, 0.07)`;
        pctx.fillRect(-plR * 1.1, plR * 0.1, plR * 2.2, plR * 0.18);
        pctx.restore();

        const nightGrad = pctx.createRadialGradient(
          lx * plR * 0.55,
          ly * plR * 0.55,
          plR * 0.35,
          0,
          0,
          plR * 1.05
        );
        nightGrad.addColorStop(0, 'rgba(7, 11, 20, 0)');
        nightGrad.addColorStop(0.75, 'rgba(7, 11, 20, 0.38)');
        nightGrad.addColorStop(1, 'rgba(7, 11, 20, 0.82)');
        pctx.fillStyle = nightGrad;
        pctx.fillRect(-plR - 2, -plR - 2, plR * 2 + 4, plR * 2 + 4);

        pctx.strokeStyle = `rgba(${body.rimRgb}, 0.45)`;
        pctx.lineWidth = Math.max(1.2, plR * 0.04);
        pctx.beginPath();
        pctx.arc(0, 0, plR - 0.5, body.lightAngle - 1.15, body.lightAngle + 1.15);
        pctx.stroke();
        pctx.restore();

        if (body.hasRings) {
          pctx.save();
          pctx.rotate(body.ringTilt);
          pctx.strokeStyle = `rgba(${body.rimRgb}, 0.36)`;
          pctx.lineWidth = Math.max(2.2, plR * 0.14);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 2.05, plR * 0.46, 0, 0, Math.PI);
          pctx.stroke();
          pctx.strokeStyle = `rgba(${body.bandRgb}, 0.18)`;
          pctx.lineWidth = Math.max(1.2, plR * 0.06);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 1.72, plR * 0.38, 0, 0, Math.PI);
          pctx.stroke();
          pctx.restore();
        }
        pctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      this.sceneryBodyCaches[index] = entry;
      return entry;
    }

    // Black hole static caches (back halo+lensing+back disk, front event horizon+photon ring+front disk, streak)
    const horizonR = br * 0.84;
    const diskRx = br * 2.75;
    const diskRy = br * 0.46;
    const lensR = br * 2.95;
    const halfSize = Math.ceil(Math.max(lensR, diskRx * 1.15)) + 2;
    const size = halfSize * 2;

    const backCanvas =
      existing && existing.kind === 'black_hole'
        ? existing.backCanvas
        : document.createElement('canvas');
    backCanvas.width = Math.ceil(size * resScale);
    backCanvas.height = Math.ceil(size * resScale);
    const bctx = backCanvas.getContext('2d');
    if (bctx) {
      bctx.clearRect(0, 0, backCanvas.width, backCanvas.height);
      bctx.save();
      bctx.scale(resScale, resScale);
      bctx.translate(halfSize, halfSize);

      if (quality !== 'low') {
        const lensGrad = bctx.createRadialGradient(0, 0, horizonR * 0.85, 0, 0, lensR);
        lensGrad.addColorStop(0, `rgba(${body.secondaryRgb}, 0.36)`);
        lensGrad.addColorStop(0.32, `rgba(${body.accretionRgb}, 0.24)`);
        lensGrad.addColorStop(0.66, `rgba(${body.secondaryRgb}, 0.07)`);
        lensGrad.addColorStop(1, 'rgba(11, 19, 32, 0)');
        bctx.fillStyle = lensGrad;
        bctx.beginPath();
        bctx.arc(0, 0, lensR, 0, Math.PI * 2);
        bctx.fill();
      }

      bctx.rotate(body.diskTilt);
      bctx.globalCompositeOperation = 'screen';

      if (quality !== 'low') {
        const lensingCount = quality === 'medium' ? 3 : 6;
        for (let lIdx = 0; lIdx < lensingCount; lIdx++) {
          const frac = lensingCount > 1 ? lIdx / (lensingCount - 1) : 0;
          const archR = horizonR * (1.03 + frac * 0.48);
          const stretchX = archR * (1.04 + frac * 0.16);
          const alpha = (0.48 - frac * 0.34).toFixed(3);
          bctx.strokeStyle =
            lIdx < (quality === 'medium' ? 1 : 2)
              ? `rgba(${body.hotRgb}, ${alpha})`
              : `rgba(${body.accretionRgb}, ${alpha})`;
          bctx.lineWidth = Math.max(0.85, br * (0.048 - frac * 0.025));

          bctx.beginPath();
          bctx.ellipse(0, -horizonR * 0.05, stretchX, archR * 1.06, 0, Math.PI * 1.02, Math.PI * 1.98);
          bctx.stroke();

          bctx.beginPath();
          bctx.ellipse(0, horizonR * 0.05, stretchX * 0.96, archR * 0.94, 0, Math.PI * 0.04, Math.PI * 0.96);
          bctx.stroke();
        }
      }

      const backGlow = bctx.createRadialGradient(0, 0, horizonR * 0.95, 0, 0, diskRx);
      backGlow.addColorStop(0, `rgba(${body.hotRgb}, 0.62)`);
      backGlow.addColorStop(0.32, `rgba(${body.accretionRgb}, 0.45)`);
      backGlow.addColorStop(0.7, `rgba(${body.secondaryRgb}, 0.18)`);
      backGlow.addColorStop(1, `rgba(${body.secondaryRgb}, 0)`);
      bctx.strokeStyle = backGlow;
      bctx.lineWidth = Math.max(4, br * 0.32);
      bctx.beginPath();
      bctx.ellipse(0, 0, diskRx * 0.88, diskRy, 0, Math.PI, Math.PI * 2);
      bctx.stroke();

      bctx.restore();
    }

    const frontCanvas =
      existing && existing.kind === 'black_hole'
        ? existing.frontCanvas
        : document.createElement('canvas');
    frontCanvas.width = Math.ceil(size * resScale);
    frontCanvas.height = Math.ceil(size * resScale);
    const fctx = frontCanvas.getContext('2d');
    if (fctx) {
      fctx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
      fctx.save();
      fctx.scale(resScale, resScale);
      fctx.translate(halfSize, halfSize);

      // Event Horizon Sphere
      fctx.save();
      fctx.beginPath();
      fctx.arc(0, 0, horizonR, 0, Math.PI * 2);
      fctx.clip();

      const voidGrad = fctx.createRadialGradient(
        -body.flareSide * horizonR * 0.28,
        horizonR * 0.2,
        horizonR * 0.1,
        0,
        0,
        horizonR * 1.05
      );
      voidGrad.addColorStop(0, '#0C1322');
      voidGrad.addColorStop(0.55, '#03060E');
      voidGrad.addColorStop(1, '#010205');
      fctx.fillStyle = voidGrad;
      fctx.fillRect(-horizonR - 2, -horizonR - 2, horizonR * 2 + 4, horizonR * 2 + 4);

      fctx.strokeStyle = `rgba(${body.accretionRgb}, 0.09)`;
      fctx.lineWidth = Math.max(1, br * 0.05);
      fctx.beginPath();
      fctx.arc(body.flareSide * horizonR * 0.16, -horizonR * 0.1, horizonR * 0.62, 0.4, 3.6);
      fctx.stroke();
      fctx.restore();

      // Luminous photon ring
      fctx.save();
      fctx.globalCompositeOperation = 'screen';
      const rimGrad = fctx.createLinearGradient(
        -horizonR * body.flareSide,
        horizonR * 0.5,
        horizonR * body.flareSide,
        -horizonR * 0.5
      );
      rimGrad.addColorStop(0, `rgba(${body.secondaryRgb}, 0.42)`);
      rimGrad.addColorStop(0.52, `rgba(${body.accretionRgb}, 0.78)`);
      rimGrad.addColorStop(1, `rgba(${body.hotRgb}, 0.96)`);
      fctx.strokeStyle = rimGrad;
      fctx.lineWidth = Math.max(1.5, br * 0.07);
      fctx.beginPath();
      fctx.arc(0, 0, horizonR + 0.6, 0, Math.PI * 2);
      fctx.stroke();

      fctx.strokeStyle = `rgba(${body.hotRgb}, 0.85)`;
      fctx.lineWidth = Math.max(1, br * 0.04);
      const crescentBase = body.flareSide > 0 ? -0.45 : Math.PI - 0.45;
      fctx.beginPath();
      fctx.arc(0, 0, horizonR + 1.2, crescentBase - 0.85, crescentBase + 0.85);
      fctx.stroke();
      fctx.restore();

      // Front Accretion Disk static bands
      fctx.save();
      fctx.rotate(body.diskTilt);
      fctx.globalCompositeOperation = 'screen';

      const frontGrad = fctx.createRadialGradient(0, 0, horizonR * 0.8, 0, 0, diskRx);
      frontGrad.addColorStop(0, `rgba(${body.hotRgb}, 0.86)`);
      frontGrad.addColorStop(0.36, `rgba(${body.accretionRgb}, 0.68)`);
      frontGrad.addColorStop(0.75, `rgba(${body.secondaryRgb}, 0.24)`);
      frontGrad.addColorStop(1, `rgba(${body.secondaryRgb}, 0)`);
      fctx.strokeStyle = frontGrad;
      fctx.lineWidth = Math.max(3.6, br * 0.26);
      fctx.beginPath();
      fctx.ellipse(0, 0, diskRx * 0.9, diskRy, 0, 0.02, Math.PI - 0.02);
      fctx.stroke();

      fctx.strokeStyle = `rgba(${body.hotRgb}, 0.88)`;
      fctx.lineWidth = Math.max(1.4, br * 0.085);
      fctx.beginPath();
      fctx.ellipse(0, 0, br * 1.85, diskRy * 0.62, 0, 0.08, Math.PI - 0.08);
      fctx.stroke();

      const wingGrad = fctx.createLinearGradient(-diskRx * 1.12, 0, diskRx * 1.12, 0);
      wingGrad.addColorStop(0, 'rgba(0,0,0,0)');
      wingGrad.addColorStop(0.24, `rgba(${body.accretionRgb}, 0.48)`);
      wingGrad.addColorStop(0.5, `rgba(${body.hotRgb}, 0.72)`);
      wingGrad.addColorStop(0.76, `rgba(${body.accretionRgb}, 0.48)`);
      wingGrad.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = wingGrad;
      fctx.beginPath();
      fctx.ellipse(0, diskRy * 0.16, diskRx * 1.12, Math.max(1.2, br * 0.06), 0, 0, Math.PI * 2);
      fctx.fill();
      fctx.restore();

      fctx.restore();
    }

    let streakCanvas: HTMLCanvasElement | null = null;
    const streakHalfW = Math.ceil(br * 2.55) + 2;
    const streakHalfH = Math.ceil(Math.max(1.2, br * 0.045)) + 2;
    if (quality !== 'low') {
      streakCanvas =
        existing && existing.kind === 'black_hole' && existing.streakCanvas
          ? existing.streakCanvas
          : document.createElement('canvas');
      streakCanvas.width = Math.ceil(streakHalfW * 2 * resScale);
      streakCanvas.height = Math.ceil(streakHalfH * 2 * resScale);
      const stctx = streakCanvas.getContext('2d');
      if (stctx) {
        stctx.clearRect(0, 0, streakCanvas.width, streakCanvas.height);
        stctx.save();
        stctx.scale(resScale, resScale);
        stctx.translate(streakHalfW, streakHalfH);
        const streakLen = br * 2.55;
        const streakGrad = stctx.createLinearGradient(-streakLen, 0, streakLen, 0);
        streakGrad.addColorStop(0, `rgba(${body.accretionRgb}, 0)`);
        streakGrad.addColorStop(0.35, `rgba(${body.accretionRgb}, 0.45)`);
        streakGrad.addColorStop(0.5, `rgba(${body.hotRgb}, 0.92)`);
        streakGrad.addColorStop(0.65, `rgba(${body.accretionRgb}, 0.45)`);
        streakGrad.addColorStop(1, `rgba(${body.accretionRgb}, 0)`);
        stctx.fillStyle = streakGrad;
        stctx.beginPath();
        stctx.ellipse(0, 0, streakLen, Math.max(1.1, br * 0.042), 0, 0, Math.PI * 2);
        stctx.fill();
        stctx.restore();
      }
    }

    const entry = {
      kind: 'black_hole' as const,
      br,
      quality,
      dpr: resScale,
      halfSize,
      backCanvas,
      frontCanvas,
      streakCanvas,
      streakHalfW,
      streakHalfH,
    };
    this.sceneryBodyCaches[index] = entry;
    return entry;
  }

  private resize = (): void => {
    this.profFrameMarkers |= MARKER_RESIZE;
    const parent = this.canvas.parentElement;
    const w = Math.max(1, Math.floor(parent ? parent.clientWidth : window.innerWidth));
    const h = Math.max(1, Math.floor(parent ? parent.clientHeight : window.innerHeight));
    const metrics = this.computeBackingMetrics(w, h);
    const nextDpr = metrics.scale;
    const maxDim = Math.max(w, h);
    const dprChanged = nextDpr !== this.dpr;
    const maxDimChanged = maxDim !== this.titleWarmUpMaxDim;
    this.dpr = nextDpr;
    this.width = w;
    this.height = h;
    this.canvas.width = metrics.bw;
    this.canvas.height = metrics.bh;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in this.ctx) {
      this.ctx.imageSmoothingQuality = 'low';
    }
    this.ensureBgCache(w, h);
    if (
      this.effectiveQuality === 'low' ||
      !this.nebulaCache ||
      this.nebulaCache.maxDim !== maxDim
    ) {
      this.rebuildNebulaCache(w, h);
    }
    this.ensureDamageVignetteCache(w, h);
    if (dprChanged || maxDimChanged) {
      this.titleWarmUpStage = 0;
      this.titleWarmUpSubIdx = 0;
      this.titleWarmUpDpr = nextDpr;
      this.titleWarmUpMaxDim = maxDim;
      this.titleWarmUpDone = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputSuspended || this.isAutomatedTest()) return;
    const code = e.code;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (this.state === 'UPGRADE') {
      if (code === 'Digit1' || code === 'Numpad1') {
        this.selectUpgradeByIndex(0);
      } else if (code === 'Digit2' || code === 'Numpad2') {
        this.selectUpgradeByIndex(1);
      } else if (code === 'Digit3' || code === 'Numpad3') {
        this.selectUpgradeByIndex(2);
      } else if (code === 'KeyR') {
        this.rerollUpgrades();
      }
      return;
    }

    if (
      import.meta.env.DEV &&
      this.state === 'PLAYING' &&
      !this.playerDying &&
      e.shiftKey
    ) {
      if (code === 'Digit5') {
        this.debugJumpToWave(5);
        return;
      }
      if (code === 'Digit0') {
        this.debugJumpToWave(10);
        return;
      }
    }

    if (this.matchesSlot(code, this.keyboardControls.pause)) {
      if (this.tutorialActive) return;
      if (this.state === 'PLAYING' || this.state === 'COUNTDOWN' || this.state === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.state === 'INTRO_CUTSCENE') {
      if (
        (code === 'Space' || code === 'Enter' || code === 'Escape') &&
        (this.cutsceneController?.getElapsedTime() ?? 0) > 0.25
      ) {
        this.skipCutscene();
      }
      return;
    }

    if (this.state === 'TITLE_MENU') {
      if (code === 'Enter' || code === 'Space') {
        if (this.hasValidSave()) {
          return;
        }
        this.startNewGame();
      }
      return;
    }

    if (this.state === 'GAME_OVER') {
      return;
    }

    if (this.state === 'PLAYING' && !this.playerDying) {
      const wasHeld = this.heldInputs.has(code);
      this.heldInputs.add(code);

      if (!wasHeld && this.matchesSlot(code, this.keyboardControls.dash)) {
        this.player.dashBufferTimer = 0.14;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldInputs.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.toCanvasCoords(e.clientX, e.clientY, rect);
    this.mouseX = pt.x;
    this.mouseY = pt.y;
    this.mouseMovedRecently = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.inputSuspended || this.isAutomatedTest()) return;
    const mouseCode = `Mouse${e.button}`;

    if (
      this.matchesSlot(mouseCode, this.keyboardControls.pause) &&
      !this.tutorialActive &&
      (this.state === 'PLAYING' || this.state === 'PAUSED')
    ) {
      this.togglePause();
      return;
    }

    if (this.state !== 'PLAYING' || this.playerDying) return;
    this.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.toCanvasCoords(e.clientX, e.clientY, rect);
    this.mouseX = pt.x;
    this.mouseY = pt.y;
    this.mouseMovedRecently = true;

    const wasHeld = this.heldInputs.has(mouseCode);
    this.heldInputs.add(mouseCode);

    if (!wasHeld && this.matchesSlot(mouseCode, this.keyboardControls.dash)) {
      this.player.dashBufferTimer = 0.14;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    this.heldInputs.delete(`Mouse${e.button}`);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.state === 'PLAYING') {
      e.preventDefault();
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.isAutomatedTest() || this.state !== 'PLAYING' || this.playerDying) return;
    e.preventDefault();
    this.audio.unlock();
    this.touchMode = true;
    this.mouseMovedRecently = false;

    const rect = this.canvas.getBoundingClientRect();
    const maxR = this.getStickRadius();
    const moveOriginX = this.mobileControls.movePos.x * this.width;
    const moveOriginY = this.mobileControls.movePos.y * this.height;
    const aimOriginX = this.mobileControls.aimPos.x * this.width;
    const aimOriginY = this.mobileControls.aimPos.y * this.height;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const { x: tx, y: ty } = this.toCanvasCoords(t.clientX, t.clientY, rect);

      if (this.mobileControls.fixedSticks) {
        const dMove = Math.hypot(tx - moveOriginX, ty - moveOriginY);
        const dAim = Math.hypot(tx - aimOriginX, ty - aimOriginY);
        let assignMove = false;
        let assignAim = false;

        if (this.moveTouch === null && this.aimTouch === null) {
          if (dMove <= dAim) assignMove = true;
          else assignAim = true;
        } else if (this.moveTouch === null) {
          assignMove = true;
        } else if (this.aimTouch === null) {
          assignAim = true;
        }

        if (assignMove) {
          const rawX = tx - moveOriginX;
          const rawY = ty - moveOriginY;
          const dist = Math.hypot(rawX, rawY);
          const clamped = Math.min(dist, maxR);
          const angle = Math.atan2(rawY, rawX);
          this.moveTouch = {
            id: t.identifier,
            originX: moveOriginX,
            originY: moveOriginY,
            currX: dist > 0 ? moveOriginX + Math.cos(angle) * clamped : moveOriginX,
            currY: dist > 0 ? moveOriginY + Math.sin(angle) * clamped : moveOriginY,
            dx: dist > 6 ? (Math.cos(angle) * clamped) / maxR : 0,
            dy: dist > 6 ? (Math.sin(angle) * clamped) / maxR : 0,
          };
        } else if (assignAim) {
          const rawX = tx - aimOriginX;
          const rawY = ty - aimOriginY;
          const dist = Math.hypot(rawX, rawY);
          const clamped = Math.min(dist, maxR);
          const angle = Math.atan2(rawY, rawX);
          this.aimTouch = {
            id: t.identifier,
            originX: aimOriginX,
            originY: aimOriginY,
            currX: dist > 0 ? aimOriginX + Math.cos(angle) * clamped : aimOriginX,
            currY: dist > 0 ? aimOriginY + Math.sin(angle) * clamped : aimOriginY,
            dx: dist > 8 ? Math.cos(angle) : 0,
            dy: dist > 8 ? Math.sin(angle) : 0,
          };
        }
      } else {
        const moveLeftAimRight =
          this.mobileControls.movePos.x < 0.5 && this.mobileControls.aimPos.x >= 0.5;
        const aimLeftMoveRight =
          this.mobileControls.movePos.x >= 0.5 && this.mobileControls.aimPos.x < 0.5;
        const prefersMove = moveLeftAimRight
          ? tx < this.width * 0.5
          : aimLeftMoveRight
            ? tx >= this.width * 0.5
            : Math.hypot(tx - moveOriginX, ty - moveOriginY) <=
              Math.hypot(tx - aimOriginX, ty - aimOriginY);

        if (prefersMove && this.moveTouch === null) {
          this.moveTouch = {
            id: t.identifier,
            originX: tx,
            originY: ty,
            currX: tx,
            currY: ty,
            dx: 0,
            dy: 0,
          };
        } else if (!prefersMove && this.aimTouch === null) {
          this.aimTouch = {
            id: t.identifier,
            originX: tx,
            originY: ty,
            currX: tx,
            currY: ty,
            dx: 0,
            dy: 0,
          };
        }
      }
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.state !== 'PLAYING' || this.playerDying) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const maxR = this.getStickRadius();

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const { x: tx, y: ty } = this.toCanvasCoords(t.clientX, t.clientY, rect);

      if (this.moveTouch && t.identifier === this.moveTouch.id) {
        const rawX = tx - this.moveTouch.originX;
        const rawY = ty - this.moveTouch.originY;
        const dist = Math.hypot(rawX, rawY);
        const clamped = Math.min(dist, maxR);
        const angle = Math.atan2(rawY, rawX);
        this.moveTouch.currX = this.moveTouch.originX + Math.cos(angle) * clamped;
        this.moveTouch.currY = this.moveTouch.originY + Math.sin(angle) * clamped;
        this.moveTouch.dx = dist > 6 ? (Math.cos(angle) * clamped) / maxR : 0;
        this.moveTouch.dy = dist > 6 ? (Math.sin(angle) * clamped) / maxR : 0;
      } else if (this.aimTouch && t.identifier === this.aimTouch.id) {
        const rawX = tx - this.aimTouch.originX;
        const rawY = ty - this.aimTouch.originY;
        const dist = Math.hypot(rawX, rawY);
        const clamped = Math.min(dist, maxR);
        const angle = Math.atan2(rawY, rawX);
        this.aimTouch.currX = this.aimTouch.originX + Math.cos(angle) * clamped;
        this.aimTouch.currY = this.aimTouch.originY + Math.sin(angle) * clamped;
        this.aimTouch.dx = dist > 8 ? Math.cos(angle) : 0;
        this.aimTouch.dy = dist > 8 ? Math.sin(angle) : 0;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const id = e.changedTouches[i].identifier;
      if (this.moveTouch && this.moveTouch.id === id) {
        this.moveTouch = null;
      }
      if (this.aimTouch && this.aimTouch.id === id) {
        this.aimTouch = null;
      }
    }
  };

  private handleBlur = (): void => {
    this.clearAllInputs();
    if (this.isAutomatedTest()) {
      return;
    }
    if (this.state === 'PLAYING' && !this.playerDying) {
      this.state = 'PAUSED';
      this.resetAutoQualityWindow(performance.now(), 2000);
      this.emitHud();
    }
    void this.audio.suspend();
  };

  private handleFocus = (): void => {
    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.resetAutoQualityWindow(now, 2000);
    if (typeof document === 'undefined' || !document.hidden) {
      void this.audio.resume();
    }
  };

  private handleVisibilityChange = (): void => {
    const now = performance.now();
    this.lastTime = now;
    this.fpsLastActiveFrameTime = 0;
    this.resetFpsStats(now);
    this.resetAutoQualityWindow(now, 2000);
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearAllInputs();
      if (this.benchmarkActive) {
        this.abortBenchmark('hidden');
        void this.audio.suspend();
        return;
      }
      if (this.isolationActive) {
        this.abortIsolationBenchmark('hidden');
        void this.audio.suspend();
        return;
      }
      if (this.diagnosticActive) {
        this.abortDiagnosticBenchmark('hidden');
        void this.audio.suspend();
        return;
      }
      if ((this.state === 'PLAYING' || this.state === 'COUNTDOWN') && !this.playerDying) {
        this.pausedFromState = this.state;
        this.state = 'PAUSED';
        this.emitHud();
      }
      void this.audio.suspend();
    } else {
      void this.audio.resume();
    }
  };

  private attachCanvasPointerListeners(target: HTMLCanvasElement): void {
    target.addEventListener('mousemove', this.handleMouseMove);
    target.addEventListener('mousedown', this.handleMouseDown);
    target.addEventListener('contextmenu', this.handleContextMenu);
    target.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    target.addEventListener('touchmove', this.handleTouchMove, { passive: false });
  }

  private detachCanvasPointerListeners(target: HTMLCanvasElement): void {
    target.removeEventListener('mousemove', this.handleMouseMove);
    target.removeEventListener('mousedown', this.handleMouseDown);
    target.removeEventListener('contextmenu', this.handleContextMenu);
    target.removeEventListener('touchstart', this.handleTouchStart);
    target.removeEventListener('touchmove', this.handleTouchMove);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    document.addEventListener('fullscreenchange', this.resize);
    document.addEventListener('webkitfullscreenchange', this.resize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('focus', this.handleFocus);
    this.attachCanvasPointerListeners(this.canvas);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('touchend', this.handleTouchEnd);
    window.addEventListener('touchcancel', this.handleTouchEnd);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    document.removeEventListener('fullscreenchange', this.resize);
    document.removeEventListener('webkitfullscreenchange', this.resize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('focus', this.handleFocus);
    this.detachCanvasPointerListeners(this.canvas);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('touchend', this.handleTouchEnd);
    window.removeEventListener('touchcancel', this.handleTouchEnd);
  }

  private getTargetArenaZoom(): number {
    if (this.wave < 10) return 1;
    return Math.max(0.68, 0.76 - Math.floor((this.wave - 10) / 5) * 0.04);
  }

  private prepareWave(waveNum: number, isReload = false): void {
    if (this.gameMode === 'daily') {
      // Cada onda parte de uma semente própria: o que aconteceu antes não muda as ondas seguintes.
      this.gameplayRngFn = createSeededRng((getDailySeed() ^ Math.imul(waveNum, 0x9e3779b1)) >>> 0);
    }
    if (!isReload) {
      this.applyPendingAutoQualityIfReady(performance.now());
    }
    this.profFrameMarkers |= MARKER_WAVE;
    this.wave = waveNum;
    let startBiomeJump = false;
    if (!this.isAutomatedTest() && this.getBiomeIndex() !== this.sceneryBiome) {
      if (!isReload && waveNum > 1 && this.sceneryBiome >= 0) {
        // Troca com animação de salto: o cenário novo é aplicado no pico do clarão.
        startBiomeJump = true;
      } else {
        this.generateCombatScenery();
      }
    }
    if (!startBiomeJump && this.biomeJumpT >= 0) {
      this.biomeJumpT = -1;
      this.biomeJumpPending = false;
    }
    if (!this.isAutomatedTest()) {
      if (waveNum > this.runMaxWave) this.runMaxWave = waveNum;
      if (waveNum % 5 === 0) {
        this.runBossWaveDamageTaken = 0;
      }
      if (this.gameMode === 'standard') {
        if (waveNum >= 10) this.tryUnlockMidRunAchievement('wave10');
        if (waveNum >= 20) this.tryUnlockMidRunAchievement('wave20');
      }
    }
    this.bastilhaWaveShieldReady = SHIP_DEFS[this.getActiveShipId()].stats.contactShieldPerWave > 0;
    if (!isReload && this.emergencyRepairCooldownWaves > 0) {
      this.emergencyRepairCooldownWaves -= 1;
    }

    const queue: EnemyType[] = [];
    const isBossWave = waveNum % 5 === 0;
    if (!isBossWave && (waveNum + 1) % 5 === 0) {
      // Preload upcoming boss sprite 1 wave ahead (with decode + 1x1 GPU warm)
      this.ensureBossSpriteLoaded(getBossKindForWave(waveNum + 1));
    }
    if (!this.isAutomatedTest() || this.benchmarkActive) {
      this.audio.setMusicUpgradeLow(false);
      this.audio.playMusic(isBossWave ? 'boss' : 'battle', isReload ? 1.0 : 1.2);
    }

    if (isBossWave) {
      const bossKind = getBossKindForWave(waveNum);
      const isMain = isMainBossKind(bossKind);
      const bossTier = Math.floor(waveNum / 5);
      const cycle = this.getBossCycle(waveNum);
      const bossType: EnemyType = isMain ? 'BOSS' : 'MINI_BOSS';
      queue.push(bossType);
      const rawEscorts = BOSS_ESCORT_BASE + bossTier + Math.floor(cycle / 2);
      const qualityCap = this.getMaxLiveEnemiesForQuality() - 1;
      const escortCount = Math.max(0, Math.min(BOSS_ESCORT_MAX, rawEscorts, qualityCap));
      for (let i = 0; i < escortCount; i++) {
        if (waveNum > 10) {
          const er = this.grand();
          queue.push(er < 0.4 ? 'WRAITH' : er < 0.72 ? 'LANCER' : 'PRISM');
        } else {
          queue.push(this.grand() < 0.54 ? 'SCOUT' : 'STRIKER');
        }
      }
    } else {
      // Controlled gradual ramp for Waves 1-9; reset count at Wave 11 to match Wave 1 for the new Sentinel Fleet
      const effectiveWave = waveNum >= 11 ? waveNum - 10 : waveNum;
      const totalCount = 2 + Math.round(effectiveWave * 1.5);

      for (let i = 0; i < totalCount; i++) {
        const r = this.grand();
        if (waveNum === 1) {
          queue.push('SCOUT');
        } else if (waveNum === 2) {
          queue.push(r < 0.78 ? 'SCOUT' : 'STRIKER');
        } else if (waveNum === 3) {
          queue.push(r < 0.65 ? 'SCOUT' : 'STRIKER');
        } else if (waveNum === 4) {
          if (i === totalCount - 1) queue.push('BASTION');
          else queue.push(r < 0.56 ? 'SCOUT' : 'STRIKER');
        } else if (waveNum <= 10) {
          if (r < 0.4) queue.push('SCOUT');
          else if (r < 0.7) queue.push('STRIKER');
          else if (r < 0.87) queue.push('BASTION');
          else queue.push('SPLITTER');
        } else {
          // Wave 11+: pre-Wave 10 Sentinels no longer appear; spawn new Sentinel Fleet exclusively
          if (r < 0.24) queue.push('WRAITH');
          else if (r < 0.54) queue.push('LANCER');
          else if (r < 0.78) queue.push('AEGIS');
          else queue.push('PRISM');
        }
      }
    }

    this.waveSpawnQueue = queue;
    const fastWavesMult = this.activeModifiers.includes('fastWaves') ? 1 / 1.18 : 1;
    this.spawnTimer =
      (isBossWave
        ? 0.35
        : waveNum === 1 || waveNum === 11
          ? 0.85
          : waveNum >= 10
            ? 0.45
            : 0.65) * fastWavesMult;
    if (!isReload && !isBossWave && this.activeModifiers.includes('sparkRain')) {
      this.spawnGoldenSparkShower(3);
      this.goldenShowerTimer = 4.2;
    } else {
      this.goldenShowerTimer = 0;
    }

    if (waveNum === 10) {
      this.waveBanner = this.formatWaveBanner(10);
      this.waveBannerTimer = 2.8;
      if (!startBiomeJump) {
        this.spawnShockwave(
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.75,
          PALETTE.brass,
          2.8,
          0.75,
          true
        );
      }
      this.audio.playTelegraph();
    } else if (waveNum === 11) {
      this.waveBanner = this.formatWaveBanner(11);
      this.waveBannerTimer = 2.8;
      if (!startBiomeJump) {
        this.spawnShockwave(
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.75,
          PALETTE.violet,
          2.8,
          0.75,
          true
        );
      }
      this.audio.playTelegraph();
    } else if (isBossWave) {
      const bossKind = getBossKindForWave(waveNum);
      this.waveBanner = this.formatWaveBanner(waveNum);
      this.waveBannerTimer = 2.8;
      if (!startBiomeJump) {
        this.spawnShockwave(
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.6,
          BOSS_PALETTE_COLOR[bossKind],
          2.4,
          0.6,
          true
        );
      }
      this.audio.playTelegraph();
    } else {
      this.waveBanner = this.formatWaveBanner(waveNum);
      this.waveBannerTimer = 1.9;
    }
    if (startBiomeJump) {
      this.biomeJumpT = 0;
      this.biomeJumpPending = true;
      this.biomeJumpFromX = this.player.x;
      this.biomeJumpFromY = this.player.y;
      this.biomeJumpFromAngle = this.player.angle;
      this.biomeJumpZoomStart = this.arenaZoom;
      // Portal magenta e dourado posicionado à frente da nave (direção de entrada).
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const portalOffset = Math.min(160, Math.max(96, this.height * 0.28));
      this.biomeJumpEntryAngle = -Math.PI / 2;
      this.biomeJumpEntryX = cx;
      this.biomeJumpEntryY = Math.max(this.height * 0.18, cy - portalOffset);
      // Impacto: só o clarão, sem tremor nem ondas de choque.
      this.shakeIntensity = 0;
      this.phaseShakeTimer = 0;
      for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
        this.shockwaves[i].active = false;
      }
      // Inimigos só aparecem depois da chegada ao bioma novo.
      this.spawnTimer = Math.max(this.spawnTimer, BIOME_JUMP_TOTAL_SEC - 0.2);
      this.audio.playBiomeJump();
    }
    this.emitHud();
    if (!isReload) {
      this.scheduleAutoSave();
    }
  }

  private spawnEnemy(type: EnemyType, overrideX?: number, overrideY?: number): void {
    this.profFrameMarkers |=
      type === 'MINI_BOSS' || type === 'BOSS' ? MARKER_SPAWN_BOSS : MARKER_SPAWN_ENEMY;
    let x = overrideX ?? 0;
    let y = overrideY ?? 0;

    if (overrideX === undefined || overrideY === undefined) {
      const zoom = Math.max(0.55, this.arenaZoom);
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const halfW = (this.width * 0.5) / zoom;
      const halfH = (this.height * 0.5) / zoom;
      const margin = 92 / zoom;

      // If player flew far outside visible zone, spawn near a ring around player so combat remains active
      const playerFarOffscreen =
        Math.abs(this.player.x - cx) > halfW + 140 || Math.abs(this.player.y - cy) > halfH + 140;

      if (playerFarOffscreen) {
        const ang = this.grand() * Math.PI * 2;
        const spawnDist = Math.max(halfW, halfH) * 0.65 + 140;
        x = this.player.x + Math.cos(ang) * spawnDist;
        y = this.player.y + Math.sin(ang) * spawnDist;
      } else {
        const minX = cx - halfW;
        const maxX = cx + halfW;
        const minY = cy - halfH;
        const maxY = cy + halfH;
        const side = Math.floor(this.grand() * 4);
        if (side === 0) {
          x = minX + this.grand() * (maxX - minX);
          y = minY - margin;
        } else if (side === 1) {
          x = maxX + margin;
          y = minY + this.grand() * (maxY - minY);
        } else if (side === 2) {
          x = minX + this.grand() * (maxX - minX);
          y = maxY + margin;
        } else {
          x = minX - margin;
          y = minY + this.grand() * (maxY - minY);
        }
      }
    }

    const hpScale =
      this.wave < 10
        ? 1 + Math.floor((this.wave - 1) / 4)
        : 3 + Math.floor((this.wave - 10) / 2);
    let radius = 16;
    let hp = 2;

    let bossKindForSpawn: BossKind | undefined;
    switch (type) {
      case 'SCOUT':
        radius = 16;
        hp = 2 + Math.floor((hpScale - 1) * 0.5);
        break;
      case 'MINI_SCOUT':
        radius = 11;
        hp = 1;
        break;
      case 'STRIKER':
        radius = 18;
        hp = 3 + Math.floor((hpScale - 1) * 0.65);
        break;
      case 'BASTION':
        radius = 25;
        hp = 6 + hpScale;
        break;
      case 'SPLITTER':
        radius = 21;
        hp = 4 + Math.floor(hpScale * 0.75);
        break;
      case 'WRAITH':
        radius = 17;
        hp = 3 + Math.floor((hpScale - 1) * 0.55);
        break;
      case 'LANCER':
        radius = 19;
        hp = 5 + Math.floor((hpScale - 1) * 0.7);
        break;
      case 'AEGIS':
        radius = 27;
        hp = 9 + Math.floor(hpScale * 1.15);
        break;
      case 'PRISM':
        radius = 22;
        hp = 7 + Math.floor(hpScale * 0.85);
        break;
      case 'MINI_BOSS': {
        const tier = Math.max(1, Math.floor(this.wave / 5));
        const cycle = this.getBossCycle(this.wave);
        bossKindForSpawn = getBossKindForWave(this.wave);
        if (isMainBossKind(bossKindForSpawn)) bossKindForSpawn = 'SENTINEL';
        radius = BOSS_RADIUS_BY_KIND[bossKindForSpawn];
        const baseHp = MINI_BOSS_BASE_HP + MINI_BOSS_HP_STEP * (tier - 1);
        hp = Math.round(baseHp * (1 + BOSS_CYCLE_HP_BONUS * cycle));
        this.ensureBossSpriteLoaded(bossKindForSpawn);
        break;
      }
      case 'BOSS': {
        const tier = Math.max(1, Math.floor(this.wave / 10));
        const cycle = this.getBossCycle(this.wave);
        bossKindForSpawn = getBossKindForWave(this.wave);
        if (!isMainBossKind(bossKindForSpawn)) bossKindForSpawn = 'DREADNOUGHT';
        radius = BOSS_RADIUS_BY_KIND[bossKindForSpawn];
        const baseHp = BOSS_BASE_HP + BOSS_HP_STEP * (tier - 1);
        hp = Math.round(baseHp * (1 + BOSS_CYCLE_HP_BONUS * cycle));
        this.ensureBossSpriteLoaded(bossKindForSpawn);
        break;
      }
    }

    const enemy = this.freeEnemies.pop();
    if (!enemy) return;
    enemy.id = this.nextEnemyId++;
    enemy.type = type;
    // Semente própria do inimigo (só no Desafio Diário): seu comportamento não depende do FPS.
    enemy.rngState = this.gameplayRngFn ? Math.floor(this.grand() * 4294967296) >>> 0 : 0;
    enemy.x = x;
    enemy.y = y;
    enemy.vx = 0;
    enemy.vy = 0;
    enemy.angle = Math.atan2(this.player.y - y, this.player.x - x);
    enemy.radius = radius;
    enemy.hp = hp;
    enemy.maxHp = hp;
    enemy.hitFlash = 0;
    enemy.aiState = 'APPROACH';
    enemy.aiTimer = type === 'MINI_BOSS' || type === 'BOSS' ? 1.25 : 1.0 + this.erand(enemy) * 1.1;
    enemy.targetAngle = enemy.angle;
    enemy.spin = this.rand() * Math.PI * 2;
    enemy.phase = 1;
    enemy.lastPhaseFx = 1;
    enemy.phaseSparkTimer = 0;
    enemy.bossKind = bossKindForSpawn;
    enemy.patternIndex = 0;
    enemy.dashHitCooldown = 0;
    enemy.bossContactCooldown = 0;
    enemy.bossSubStep = 0;
    enemy.bossTimer = 0;
    enemy.bossAngle2 = enemy.angle;
    this.enemies.push(enemy);
    if (type === 'MINI_BOSS' || type === 'BOSS') {
      this.emitHud();
    }
  }

  private getParticleBudget(): number {
    if (this.effectiveQuality === 'low') return 0.28;
    if (this.effectiveQuality === 'medium') return 0.48;
    return 0.62;
  }

  private getMaxActiveParticles(): number {
    if (this.effectiveQuality === 'low') return 36;
    if (this.effectiveQuality === 'medium') return 85;
    return 110;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    drag = 0.93,
    kind: ParticleKind = 'spark',
    growth = 0,
    angle = this.rand() * Math.PI * 2,
    vAngle = 0,
    essential = false
  ): void {
    const budget = this.getParticleBudget();
    if (!essential && budget < 1 && this.rand() >= budget) return;

    const cap = this.getMaxActiveParticles();
    if (this.particleCursor >= cap) {
      this.particleCursor = 0;
    }

    // O(1) amortized ring-cursor scan bounded by quality cap; recycles oldest slot cleanly if saturated
    let slot: Particle | null = null;
    for (let n = 0; n < cap; n++) {
      const idx = (this.particleCursor + n) % cap;
      const candidate = this.particles[idx];
      if (!candidate.active) {
        slot = candidate;
        this.particleCursor = (idx + 1) % cap;
        break;
      }
    }
    if (!slot) {
      slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % cap;
    }

    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.size = size;
    slot.growth = growth;
    slot.angle = angle;
    slot.vAngle = vAngle;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.color = color;
    slot.drag = drag;
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 220,
    size = 3,
    essential = false
  ): void {
    for (let i = 0; i < count; i++) {
      const a = this.rand() * Math.PI * 2;
      const spd = speed * (0.35 + this.rand() * 0.85);
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        size * (0.6 + this.rand() * 0.8),
        0.28 + this.rand() * 0.35,
        color,
        0.92,
        'spark',
        0,
        this.rand() * Math.PI * 2,
        0,
        essential
      );
    }
  }

  private spawnAstrolabeExplosion(
    x: number,
    y: number,
    primaryColor: string,
    secondaryColor: string,
    scale: 'small' | 'medium' | 'large' | 'supernova'
  ): void {
    const mult =
      scale === 'supernova' ? 2.15 : scale === 'large' ? 1.35 : scale === 'medium' ? 1.0 : 0.72;
    const budget = this.getParticleBudget();

    // 1. Astrolabe compass shockwave rings
    this.spawnShockwave(
      x,
      y,
      (scale === 'supernova' ? 195 : 74) * mult,
      primaryColor,
      scale === 'supernova' ? 3.5 : 2.2,
      scale === 'supernova' ? 0.68 : 0.38,
      true
    );
    if (this.effectiveQuality !== 'low') {
      if (scale === 'large' || scale === 'supernova') {
        this.spawnShockwave(
          x,
          y,
          (scale === 'supernova' ? 125 : 46) * mult,
          PALETTE.ivory,
          scale === 'supernova' ? 2.6 : 1.6,
          scale === 'supernova' ? 0.45 : 0.25,
          false
        );
      }
      if (scale === 'supernova') {
        this.spawnShockwave(x, y, 270, PALETTE.coral, 2.4, 0.85, true);
      }
    }

    // 2. Rotating hull & brass armor shards
    const shardCount = Math.max(
      1,
      Math.round((scale === 'supernova' ? 14 : scale === 'large' ? 8 : 6) * mult * budget)
    );
    for (let i = 0; i < shardCount; i++) {
      const a = this.rand() * Math.PI * 2;
      const spd = (110 + this.rand() * 210) * mult;
      this.spawnParticle(
        x + (this.rand() - 0.5) * 10,
        y + (this.rand() - 0.5) * 10,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        (4.5 + this.rand() * 4.5) * (scale === 'supernova' ? 1.25 : 1),
        0.42 + this.rand() * 0.4,
        i % 3 === 0 ? PALETTE.brass : i % 3 === 1 ? primaryColor : secondaryColor,
        0.94,
        'shard',
        0,
        this.rand() * Math.PI * 2,
        (this.rand() - 0.5) * 13,
        true
      );
    }

    // 3. Fractured golden astrolabe ring arcs spinning outward (skipped in low quality)
    if (this.effectiveQuality !== 'low') {
      const baseArcCount = scale === 'supernova' ? 8 : scale === 'large' ? 4 : 2;
      const arcCount = Math.max(1, Math.round(baseArcCount * budget));
      for (let i = 0; i < arcCount; i++) {
        const a = (i / arcCount) * Math.PI * 2 + this.rand() * 0.4;
        const spd = (75 + this.rand() * 110) * mult;
        this.spawnParticle(
          x,
          y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          (11 + this.rand() * 8) * (scale === 'supernova' ? 1.35 : 1),
          0.38 + this.rand() * 0.3,
          i % 2 === 0 ? PALETTE.brass : PALETTE.ivory,
          0.92,
          'arc',
          10,
          a,
          (this.rand() - 0.5) * 5,
          true
        );
      }
    }

    // 4. 4-point celestial star glints
    const starCount = Math.max(
      1,
      Math.round((scale === 'supernova' ? 10 : scale === 'large' ? 5 : 4) * mult * budget)
    );
    for (let i = 0; i < starCount; i++) {
      const a = this.rand() * Math.PI * 2;
      const spd = (90 + this.rand() * 190) * mult;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        (5 + this.rand() * 5) * (scale === 'supernova' ? 1.3 : 1),
        0.34 + this.rand() * 0.32,
        i % 2 === 0 ? PALETTE.ivory : PALETTE.brass,
        0.9,
        'star',
        0,
        this.rand() * Math.PI,
        (this.rand() - 0.5) * 4,
        true
      );
    }

    // 5. Stylized smoke clouds (large/supernova only to avoid alpha overdraw during common wave swarms)
    if (this.effectiveQuality !== 'low' && scale !== 'small') {
      const baseSmokeCount = scale === 'supernova' ? 6 : 3;
      const smokeCount = Math.max(1, Math.round(baseSmokeCount * budget));
      for (let i = 0; i < smokeCount; i++) {
        const a = this.rand() * Math.PI * 2;
        const spd = (35 + this.rand() * 95) * mult;
        this.spawnParticle(
          x + (this.rand() - 0.5) * 14,
          y + (this.rand() - 0.5) * 14,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          (7 + this.rand() * 5) * (scale === 'supernova' ? 1.25 : 1),
          0.5 + this.rand() * 0.4,
          i % 2 === 0 ? PALETTE.smokeDark : PALETTE.smokeLight,
          0.91,
          'smoke',
          12,
          this.rand() * Math.PI * 2,
          0,
          true
        );
      }
    }

    // 6. Hot ember sparks
    const emberCount = Math.max(
      2,
      Math.round((scale === 'supernova' ? 16 : scale === 'large' ? 10 : 8) * mult * budget)
    );
    this.spawnBurst(x, y, emberCount, primaryColor, 240 * mult, 2.8, true);
  }

  private spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth = 2,
    maxLife = 0.38,
    astrolabe = false
  ): void {
    const cap =
      this.effectiveQuality === 'low' ? 6 : this.effectiveQuality === 'medium' ? 12 : 20;
    if (this.shockwaveCursor >= cap) {
      this.shockwaveCursor = 0;
    }

    let slot: Shockwave | null = null;
    for (let n = 0; n < cap; n++) {
      const idx = (this.shockwaveCursor + n) % cap;
      const candidate = this.shockwaves[idx];
      if (!candidate.active) {
        slot = candidate;
        this.shockwaveCursor = (idx + 1) % cap;
        break;
      }
    }
    if (!slot) {
      slot = this.shockwaves[this.shockwaveCursor];
      this.shockwaveCursor = (this.shockwaveCursor + 1) % cap;
    }

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 8;
    slot.maxRadius = maxRadius;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.color = color;
    slot.lineWidth = lineWidth;
    slot.astrolabe = astrolabe;
    slot.rotation = this.rand() * Math.PI * 2;
  }

  private getCachedPlusScoreText(gained: number): string {
    let cached = this.plusScoreCache.get(gained);
    if (cached === undefined) {
      cached = `+${gained}`;
      if (this.plusScoreCache.size < 256) {
        this.plusScoreCache.set(gained, cached);
      }
    }
    return cached;
  }

  private applyScoreGain(gained: number, x?: number, y?: number): void {
    if (gained <= 0) return;
    this.score += gained;
    if (!this.isAutomatedTest() && this.score > this.highScore) {
      this.highScore = this.score;
      this.newRecord = true;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // Ignore storage error
      }
    }
    if (x !== undefined && y !== undefined) {
      const skinGlow = SKIN_DEFS[this.getActiveSkinId()].comboGlowColor;
      this.spawnFloatingText(
        x,
        y - 10,
        -38,
        this.getCachedPlusScoreText(gained),
        this.combo >= 4 ? skinGlow : PALETTE.ivory,
        0.7
      );
    }
  }

  private spawnGoldenSparkShower(count: number): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const zoom = Math.max(0.55, this.arenaZoom);
    const halfW = (this.width * 0.38) / zoom;
    const halfH = (this.height * 0.38) / zoom;
    for (let i = 0; i < count; i++) {
      const sx = cx + (this.grand() * 2 - 1) * halfW;
      const sy = cy + (this.grand() * 2 - 1) * halfH;
      const a = this.grand() * Math.PI * 2;
      const spd = 25 + this.grand() * 45;
      this.spawnSpark(sx, sy, Math.cos(a) * spd, Math.sin(a) * spd, 9.5, 18, 'overdrive');
    }
  }

  private addScore(points: number, x?: number, y?: number): void {
    const gained = Math.round(points * this.combo * this.scoreMultiplier);
    this.applyScoreGain(gained, x, y);
  }

  private stepTitleWarmUp(): void {
    if (this.titleWarmUpDone) return;
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;
    const minDim = Math.min(w, h);
    const maxDim = Math.max(w, h);
    const maxRadius = Math.hypot(w, h) * 1.15;

    switch (this.titleWarmUpStage) {
      case 0: {
        // Stage 0: static viewport & cutscene overlay caches (1 cache per frame, evita travada no início)
        const idx = this.titleWarmUpSubIdx;
        if (idx === 0) this.ensureBgCache(w, h);
        else if (idx === 1) this.ensureDamageVignetteCache(w, h);
        else if (idx === 2) this.ensureCutsceneBeamSprites();
        else if (idx === 3) this.ensureCutsceneRingSprites();
        else this.cutsceneController?.warmupSprites(w, h);
        this.titleWarmUpSubIdx += 1;
        if (this.titleWarmUpSubIdx > 4) {
          this.titleWarmUpStage = 1;
          this.titleWarmUpSubIdx = 0;
        }
        break;
      }
      case 1: {
        // Stage 1: combat nebula offscreen cache
        if (
          this.effectiveQuality !== 'low' &&
          (!this.nebulaCache || this.nebulaCache.maxDim !== maxDim)
        ) {
          this.rebuildNebulaCache(w, h);
        }
        this.titleWarmUpStage = 2;
        this.titleWarmUpSubIdx = 0;
        break;
      }
      case 2: {
        // Stage 2: Mini-Boss + Boss phases 1..3 hull caches (1 per frame)
        const idx = this.titleWarmUpSubIdx;
        if (idx === 0) {
          this.ensureBossHullSprite('SENTINEL', 1);
        } else if (idx >= 1 && idx <= 3) {
          this.ensureBossHullSprite('DREADNOUGHT', idx);
        }
        this.titleWarmUpSubIdx += 1;
        if (this.titleWarmUpSubIdx > 3) {
          this.titleWarmUpStage = 3;
          this.titleWarmUpSubIdx = 0;
        }
        break;
      }
      case 3: {
        // Stage 3: Scenery body caches & black hole hotspot glows (1 body per frame)
        const idx = this.titleWarmUpSubIdx;
        if (idx < this.sceneryBodies.length) {
          const body = this.sceneryBodies[idx];
          const br = Math.max(10, minDim * body.scale);
          this.ensureSceneryBodyCache(idx, body, br);
          if (body.kind === 'black_hole') {
            this.getGlowSprite(body.accretionRgb, br * 0.92);
            this.getGlowSprite(body.hotRgb, br * 0.92 * 0.45);
          }
          this.titleWarmUpSubIdx += 1;
        } else {
          this.titleWarmUpStage = 4;
          this.titleWarmUpSubIdx = 0;
        }
        break;
      }
      case 4: {
        // Stage 4: Pre-warm common combat glow sprites + viewport cutscene glow sprites (8 per frame)
        const gridCount = TITLE_WARMUP_GLOW_COLORS.length * TITLE_WARMUP_GLOW_RADII.length;
        const extraCount = TITLE_WARMUP_EXTRA_GLOWS.length;
        const viewportCount = 9;
        const total = gridCount + extraCount + viewportCount;
        const end = Math.min(total, this.titleWarmUpSubIdx + 8);
        for (let k = this.titleWarmUpSubIdx; k < end; k++) {
          if (k < gridCount) {
            const cIdx = Math.floor(k / TITLE_WARMUP_GLOW_RADII.length);
            const rIdx = k % TITLE_WARMUP_GLOW_RADII.length;
            this.getGlowSprite(TITLE_WARMUP_GLOW_COLORS[cIdx], TITLE_WARMUP_GLOW_RADII[rIdx]);
          } else if (k < gridCount + extraCount) {
            const extra = TITLE_WARMUP_EXTRA_GLOWS[k - gridCount];
            this.getGlowSprite(extra[0], extra[1]);
          } else {
            const vIdx = k - gridCount - extraCount;
            if (vIdx === 0) this.getGlowSprite('#8A2691', maxRadius * 0.85);
            else if (vIdx === 1) this.getGlowSprite('#C83C5C', maxRadius * 0.56);
            else if (vIdx === 2) this.getGlowSprite('#E8B84B', maxRadius * 0.34);
            else if (vIdx === 3) this.getGlowSprite('#F6B2FF', minDim * 0.48);
            else if (vIdx === 4) this.getGlowSprite('#FFFFFF', minDim * 0.48 * 0.55);
            else if (vIdx === 5) this.getGlowSprite('#F6B2FF', minDim * 0.34);
            else if (vIdx === 6) this.getGlowSprite('#FFFFFF', minDim * 0.34 * 0.55);
            else if (vIdx === 7) this.getGlowSprite('#E888FF', minDim * 0.22 * 2.1);
            else if (vIdx === 8) this.getGlowSprite('#FFFDF7', minDim * 0.22 * 1.1);
          }
        }
        this.titleWarmUpSubIdx = end;
        if (this.titleWarmUpSubIdx >= total) {
          this.titleWarmUpStage = 5;
          this.titleWarmUpSubIdx = 0;
        }
        break;
      }
      case 5: {
        // Stage 5: Pre-warm cached enemy combined sprites (normal + hit-flash) & combat sprite sheets
        if (this.titleWarmUpSubIdx === 0) {
          this.warmCombatSpriteCaches();
          this.ensureAstrolabeCache(minDim);
        }
        const total = TITLE_WARMUP_ENEMY_VARIANTS.length;
        const end = Math.min(total, this.titleWarmUpSubIdx + 3);
        const q = this.effectiveQuality;
        for (let k = this.titleWarmUpSubIdx; k < end; k++) {
          const item = TITLE_WARMUP_ENEMY_VARIANTS[k];
          this.getEnemyThrusterSprite(item[0], item[1], q);
          this.getCombinedEnemySprite(item[0], item[1], false, q);
          this.getCombinedEnemySprite(item[0], item[1], true, q);
        }
        this.titleWarmUpSubIdx = end;
        if (this.titleWarmUpSubIdx >= total) {
          this.titleWarmUpStage = 6;
          this.titleWarmUpSubIdx = 0;
        }
        break;
      }
      case 6: {
        // Stage 6: Audio noise buffer, reusable filters & pools (if AudioContext is ready)
        this.audio.warmUp(false);
        this.titleWarmUpDone = true;
        break;
      }
      default:
        this.titleWarmUpDone = true;
        break;
    }
  }

  private pruneCachesForQuality(clearTransient: boolean): void {
    const quality = this.effectiveQuality;
    const qualitySuffix = `_${quality}`;
    const isLow = quality === 'low';
    const bulletKeepSuffix = isLow ? '_1' : '_0';

    if (isLow) {
      this.nebulaCache = null;
    }

    for (const key of this.enemyThrusterCache.keys()) {
      if (!key.endsWith(qualitySuffix)) {
        this.enemyThrusterCache.delete(key);
      }
    }
    for (const key of this.enemyCombinedCache.keys()) {
      if (!key.endsWith(qualitySuffix)) {
        this.enemyCombinedCache.delete(key);
      }
    }
    for (const [key, sheet] of this.enemyRotatedSheetCache.entries()) {
      if (!key.endsWith(qualitySuffix)) {
        sheet.canvas.width = 0;
        sheet.canvas.height = 0;
        this.enemyRotatedSheetCache.delete(key);
      }
    }
    for (const key of this.playerBulletSheetCache.keys()) {
      if (!key.endsWith(bulletKeepSuffix)) {
        this.playerBulletSheetCache.delete(key);
      }
    }

    const cap = this.getMaxActiveParticles();
    if (this.particleCursor >= cap) {
      this.particleCursor = 0;
    }
    for (let i = cap; i < PARTICLE_POOL_SIZE; i++) {
      this.particles[i].active = false;
    }

    if (clearTransient) {
      this.floatingTextCache.clear();
      if (this.glowSpriteCacheCount > 64) {
        this.glowSpriteCache.clear();
        this.glowSpriteCacheCount = 0;
      }
    } else if (this.glowSpriteCacheCount > 112) {
      this.glowSpriteCache.clear();
      this.glowSpriteCacheCount = 0;
    }
  }

  private warmActiveQualityCaches(): void {
    const w = this.width;
    const h = this.height;
    if (w > 0 && h > 0) {
      const minDim = Math.min(w, h);
      this.ensureBgCache(w, h);
      this.ensureDamageVignetteCache(w, h);
      this.ensureAstrolabeCache(minDim);
      if (this.effectiveQuality !== 'low') {
        this.rebuildNebulaCache(w, h);
      }
      for (let i = 0; i < this.sceneryBodies.length; i++) {
        const body = this.sceneryBodies[i];
        const br = Math.max(10, minDim * body.scale);
        this.ensureSceneryBodyCache(i, body, br);
        if (body.kind === 'black_hole') {
          this.getGlowSprite(body.accretionRgb, br * 0.92);
          if (this.effectiveQuality !== 'low') {
            this.getGlowSprite(body.hotRgb, br * 0.92 * 0.45);
          }
        }
      }
    }
    this.ensureBossHullSprite('SENTINEL', 1);
    this.ensureBossHullSprite('DREADNOUGHT', 1);
    this.ensureBossHullSprite('DREADNOUGHT', 2);
    this.ensureBossHullSprite('DREADNOUGHT', 3);
    if (this.benchmarkActive) {
      this.ensureBossHullSprite('REAPER', 1);
      this.ensureBossHullSprite('PRISM_MOTHER', 1);
      this.ensureBossHullSprite('HYDRA', 1);
      this.ensureBossHullSprite('HYDRA', 2);
      this.ensureBossHullSprite('HYDRA', 3);
      this.ensureBossHullSprite('ECLIPSE', 1);
      this.ensureBossHullSprite('ECLIPSE', 2);
      this.ensureBossHullSprite('ECLIPSE', 3);
    }
    this.warmCombatSpriteCaches();
    const q = this.effectiveQuality;
    for (let i = 0; i < TITLE_WARMUP_ENEMY_VARIANTS.length; i++) {
      const item = TITLE_WARMUP_ENEMY_VARIANTS[i];
      this.getEnemyThrusterSprite(item[0], item[1], q);
      this.getCombinedEnemySprite(item[0], item[1], false, q);
      this.getCombinedEnemySprite(item[0], item[1], true, q);
    }
  }

  private update(dt: number): void {
    this.inUpdateStep = true;
    try {
      this.updateStep(dt);
    } finally {
      this.inUpdateStep = false;
      if (this.hudDirty) {
        this.hudDirty = false;
        this.flushHud();
      }
    }
  }

  private updateStep(dt: number): void {
    this.ambientTime += dt;
    if (this.effectiveQuality === 'low' && this.graphics.fpsLimit === 30) {
      this.sceneryHalfToggle = !this.sceneryHalfToggle;
      if (this.sceneryHalfToggle) {
        this.sceneryAnimTime = this.ambientTime;
      }
    } else {
      this.sceneryAnimTime = this.ambientTime;
    }

    const targetZoom =
      this.state === 'PLAYING' ||
      this.state === 'COUNTDOWN' ||
      this.state === 'PAUSED' ||
      this.state === 'UPGRADE'
        ? this.getTargetArenaZoom()
        : 1;
    if (this.biomeJumpT >= 0) {
      const bt = this.biomeJumpT;
      if (bt < 0.5) {
        const zIn = Math.min(1, bt / 0.5);
        const easeIn = zIn * zIn * (3 - 2 * zIn);
        this.arenaZoom =
          this.biomeJumpZoomStart + (BIOME_JUMP_ZOOM_PEAK - this.biomeJumpZoomStart) * easeIn;
      } else if (bt < BIOME_JUMP_ARRIVE_SEC) {
        this.arenaZoom = BIOME_JUMP_ZOOM_PEAK;
      } else {
        const zOut = Math.min(
          1,
          (bt - BIOME_JUMP_ARRIVE_SEC) / (BIOME_JUMP_TOTAL_SEC - BIOME_JUMP_ARRIVE_SEC)
        );
        const easeOut = 1 - Math.pow(1 - zOut, 2.2);
        this.arenaZoom = BIOME_JUMP_ZOOM_PEAK + (targetZoom - BIOME_JUMP_ZOOM_PEAK) * easeOut;
      }
      // Sem tremor durante a troca de bioma.
      this.phaseShakeTimer = 0;
      this.shakeIntensity = 0;
    } else {
      this.arenaZoom += (targetZoom - this.arenaZoom) * Math.min(1, dt * 1.8);

      if (this.phaseShakeTimer > 0) {
        this.phaseShakeTimer = Math.max(0, this.phaseShakeTimer - dt);
        this.shakeIntensity = Math.max(this.shakeIntensity, 3.6);
      }

      if (this.shakeIntensity > 0.05) {
        this.shakePhase += dt;
        this.shakeIntensity *= Math.pow(0.0022, dt);
      } else {
        this.shakeIntensity = 0;
      }
    }

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
      if (this.damageFlashTimer === 0) {
        this.emitHud();
      }
    }

    if (this.repairAnimTimer > 0) {
      this.repairAnimTimer = Math.max(0, this.repairAnimTimer - dt);
      if (this.state === 'PLAYING' && !this.playerDying) {
        this.repairMoteAccum += dt;
        while (this.repairMoteAccum >= 0.055) {
          this.repairMoteAccum -= 0.055;
          const ang = this.rand() * Math.PI * 2;
          const r = 18 + this.rand() * 14;
          const px = this.player.x + Math.cos(ang) * r;
          const py = this.player.y + Math.sin(ang) * r;
          this.spawnParticle(
            px,
            py,
            -Math.cos(ang) * 28 + this.player.vx * 0.45,
            -Math.sin(ang) * 28 + this.player.vy * 0.45,
            2.1 + this.rand() * 1.4,
            0.38,
            this.rand() < 0.5 ? '#7AE4FF' : '#38BDF8',
            0.94,
            'star',
            -1.5
          );
        }
      }
      if (this.repairAnimTimer === 0) {
        this.emitHud();
      }
    }

    if (this.state === 'TITLE_MENU') {
      for (const ws of this.warpStreaks) {
        ws.z -= ws.speed * dt;
        if (ws.z <= 0.02) {
          ws.z = 0.95 + this.rand() * 0.08;
          ws.angle = this.rand() * Math.PI * 2;
        }
      }
      this.updateParticlesAndWaves(dt);
      this.stepTitleWarmUp();
      if (!this.titleMenuFrameRendered) {
        this.titleMenuFrameRendered = true;
        this.titleMenuFirstFrameAt = performance.now();
      } else if (!this.titleMenuMusicRequested && !this.isAutomatedTest()) {
        // A música só é baixada/decodificada depois do aquecimento dos caches (ou após 4 s no máximo),
        // para o decodeAudioData não competir com a montagem dos caches num celular de 2 GB.
        const waited = performance.now() - this.titleMenuFirstFrameAt;
        if (this.titleWarmUpDone || waited > TITLE_MUSIC_MAX_WAIT_MS) {
          this.titleMenuMusicRequested = true;
          this.audio.startMenuMusic();
        }
      }
      return;
    }

    if (this.state === 'INTRO_CUTSCENE') {
      if (this.cutsceneController && this.cutsceneStarted) {
        this.cutsceneController.update(dt);
      }
      return;
    }

    if (this.state === 'PAUSED' || this.state === 'UPGRADE' || this.state === 'GAME_OVER') {
      this.updateParticlesAndWaves(dt);
      return;
    }

    if (this.state === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownTimer = 0;
        this.lastCountdownInt = 0;
        this.state = 'PLAYING';
        this.pausedFromState = 'PLAYING';
        this.player.invulnTimer = 1.0;
        const now = performance.now();
        this.lastTime = now;
        this.fpsLastActiveFrameTime = 0;
        this.resetAutoQualityWindow(now, 2000);
        this.prepareWave(this.wave, true);
        return;
      }
      this.player.invulnTimer = this.countdownTimer + 1.0;
      const nextInt = Math.ceil(this.countdownTimer);
      if (nextInt !== this.lastCountdownInt) {
        this.lastCountdownInt = nextInt;
        this.emitHud();
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticlesAndWaves(dt * 0.35);
      return;
    }

    // Dramatic multi-stage player decompression & explosion sequence
    if (this.playerDying) {
      this.resetTimeScale();
      this.updatePlayerDeathSequence(dt);
      this.updateParticlesAndWaves(dt);
      this.updateFloatingTexts(dt);
      if (this.damageFlashTimer > 0) {
        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.03) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
      }
      return;
    }

    // Advance slow-motion on wall dt (never active in automated benchmark/diagnostic modes)
    if (this.isAutomatedTest()) {
      if (this.timeScale !== 1) this.resetTimeScale();
    } else if (this.slowMoHoldTimer > 0) {
      this.slowMoHoldTimer = Math.max(0, this.slowMoHoldTimer - dt);
      this.timeScale = this.slowMoStartScale;
    } else if (this.slowMoRecoverTimer > 0) {
      this.slowMoRecoverTimer = Math.max(0, this.slowMoRecoverTimer - dt);
      const t = 1 - this.slowMoRecoverTimer / this.slowMoRecoverDuration;
      this.timeScale = this.slowMoStartScale + (1 - this.slowMoStartScale) * Math.min(1, t);
      if (this.slowMoRecoverTimer <= 0) {
        this.resetTimeScale();
      }
    } else if (this.timeScale !== 1) {
      this.timeScale = 1;
    }

    const simDt = this.isAutomatedTest() ? dt : dt * this.timeScale;

    if (this.benchmarkActive && this.state === 'PLAYING') {
      this.updateBenchmarkDirector(dt);
    }

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.waveBanner = null;
        this.emitHud();
      }
    }

    if (this.biomeJumpT >= 0) {
      this.biomeJumpT += dt;
      if (this.biomeJumpPending && this.biomeJumpT >= BIOME_JUMP_PEAK_SEC) {
        this.biomeJumpPending = false;
        this.generateCombatScenery();
      }
      if (this.biomeJumpT >= BIOME_JUMP_TOTAL_SEC) {
        this.biomeJumpT = -1;
        this.biomeJumpPending = false;
        const pl = this.player;
        pl.x = this.width * 0.5;
        pl.y = this.height * 0.5;
        pl.vx = 0;
        pl.vy = 0;
        pl.angle = -Math.PI / 2;
        pl.scaleX = 1;
        pl.scaleY = 1;
        pl.invulnTimer = Math.max(pl.invulnTimer, 1.1);
      }
    }

    if (this.grazeComboCooldown > 0) {
      this.grazeComboCooldown = Math.max(0, this.grazeComboCooldown - simDt);
    }

    if (this.combo > 1) {
      this.comboTimer -= simDt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
        this.emitHud();
      }
    }

    // Staggered boss death blasts over BOSS_DEATH_DELAY before entering Upgrade modal
    if (this.bossDeathTimer > 0) {
      this.bossDeathTimer -= simDt;
      const elapsed = BOSS_DEATH_DELAY - this.bossDeathTimer;
      while (
        this.bossDeathSubIndex < BOSS_EXPLOSION_TIMES.length &&
        elapsed >= BOSS_EXPLOSION_TIMES[this.bossDeathSubIndex]
      ) {
        const idx = this.bossDeathSubIndex;
        this.bossDeathSubIndex += 1;
        const offsetAng = idx * 2.1;
        const isMainDeath = isMainBossKind(this.bossDeathKind);
        const offsetDist = idx === 0 ? 0 : isMainDeath ? 28 : 18;
        const bx = this.bossDeathX + Math.cos(offsetAng) * offsetDist;
        const by = this.bossDeathY + Math.sin(offsetAng) * offsetDist;
        const deathColor = BOSS_PALETTE_COLOR[this.bossDeathKind] ?? PALETTE.coralBright;
        this.spawnAstrolabeExplosion(
          bx,
          by,
          idx % 2 === 0 ? deathColor : PALETTE.brass,
          PALETTE.ivory,
          'large'
        );
        this.audio.playEnemyDestroy('large');
        this.shakeIntensity = Math.max(this.shakeIntensity, isMainDeath ? 16 : 11);
      }

      this.updatePlayer(simDt);
      this.updateDashTrails(simDt);
      if (this.pendingBossClear) {
        this.flushPendingBossClear();
      }
      this.updateSparks(simDt);
      this.updateParticlesAndWaves(simDt);
      this.updateFloatingTexts(simDt);

      if (this.bossDeathTimer <= 0) {
        this.bossDeathTimer = 0;
        const tier: UpgradeTier = isMainBossKind(this.bossDeathKind) ? 'superior' : 'common';
        if (this.benchmarkActive) {
          this.waveCooldown = 0;
          this.applyDeterministicBenchmarkUpgrade(tier);
          return;
        }
        if (this.playerDying || this.player.hp <= 0 || this.state !== 'PLAYING') {
          return;
        }
        this.waveCooldown = 0;
        this.enterUpgradeSelection(tier);
        return;
      }

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.1) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.isolationActive && this.state === 'PLAYING') {
      this.updateIsolationDirector(dt);
      const isoScene = BENCHMARK_ISOLATION_SCENES[this.isolationSceneIndex];
      if (isoScene === 'bg') {
        return;
      }
      if (isoScene === 'bg_player') {
        this.updatePlayer(dt);
        this.updateDashTrails(dt);
        this.updateBullets(dt);
        this.updateParticlesAndWaves(dt);
        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.1) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
        return;
      }
      this.updatePlayer(dt);
      this.updateDashTrails(dt);
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateSparks(dt);
      this.updateParticlesAndWaves(dt);
      this.updateFloatingTexts(dt);
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.1) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.diagnosticActive && this.state === 'PLAYING') {
      this.updateDiagnosticDirector(dt);
      const diagScene = BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex];
      if (
        diagScene === 'diag_clear_no_hud' ||
        diagScene === 'diag_bg_no_hud' ||
        diagScene === 'diag_bg_no_desync'
      ) {
        return;
      }
      if (diagScene === 'diag_bg_hud') {
        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.1) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
        return;
      }
      // Scene 5 (diag_c_no_damage_fx) & Scene 6 (diag_c_muted): same simulation as Isolation Scene C (20 enemies)
      this.updatePlayer(dt);
      this.updateDashTrails(dt);
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateSparks(dt);
      this.updateParticlesAndWaves(dt);
      this.updateFloatingTexts(dt);
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.1) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (!this.isAutomatedTest() && this.state === 'PLAYING') {
      this.runElapsedTime += dt;
    }
    this.updatePlayer(simDt);
    this.updateDashTrails(simDt);
    this.updateWaveSpawner(simDt);
    this.updateEnemies(simDt);
    this.updateBullets(simDt);
    if (this.pendingBossClear) {
      this.flushPendingBossClear();
    }
    this.updateChainExplosions(simDt);
    this.updateSparks(simDt);
    this.updateParticlesAndWaves(simDt);
    this.updateFloatingTexts(simDt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayerDeathSequence(dt: number): void {
    const p = this.player;
    this.playerDeathTimer += dt;

    // Slow ambient enemy drift during cinematic sequence
    for (const e of this.enemies) {
      e.x += e.vx * dt * 0.25;
      e.y += e.vy * dt * 0.25;
      e.vx *= Math.pow(0.25, dt);
      e.vy *= Math.pow(0.25, dt);
    }

    const detonateAt = 1.15;
    const finishAt = 1.88;

    if (!this.playerDetonated) {
      // Phase 1: Hull breach, spin out of control, pressurized decompression smoke jets
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += this.playerDeathSpinVel * dt;
      this.playerDeathSpinVel *= 1 + dt * 1.45;
      this.shakeIntensity = Math.max(this.shakeIntensity, 2.2 + (this.playerDeathTimer / detonateAt) * 5.5);

      // Continuous pressurized decompression smoke vents from specific points on the hull
      this.playerVentAccum += dt;
      while (this.playerVentAccum >= 0.028) {
        this.playerVentAccum -= 0.028;
        const vent = DECOMPRESSION_VENTS[Math.floor(this.rand() * DECOMPRESSION_VENTS.length)];
        const cos = Math.cos(p.angle);
        const sin = Math.sin(p.angle);
        const wx = p.x + vent.x * cos - vent.y * sin;
        const wy = p.y + vent.x * sin + vent.y * cos;
        const jetAngle = p.angle + vent.angle + (this.rand() - 0.5) * 0.38;
        const jetSpeed = 115 + this.rand() * 95;

        // Decompression vapor puff
        this.spawnParticle(
          wx,
          wy,
          Math.cos(jetAngle) * jetSpeed,
          Math.sin(jetAngle) * jetSpeed,
          5 + this.rand() * 4,
          0.55 + this.rand() * 0.4,
          this.rand() < 0.65 ? PALETTE.smokeLight : PALETTE.smokeDark,
          0.91,
          'smoke',
          26
        );

        // Hot electrical & coral sparks spraying from the breach
        if (this.rand() < 0.72) {
          const sparkSpeed = 150 + this.rand() * 140;
          this.spawnParticle(
            wx,
            wy,
            Math.cos(jetAngle) * sparkSpeed,
            Math.sin(jetAngle) * sparkSpeed,
            2.4 + this.rand() * 1.6,
            0.22 + this.rand() * 0.25,
            this.rand() < 0.55 ? PALETTE.brass : PALETTE.coralBright,
            0.9,
            'spark'
          );
        }
      }

      // Staggered internal hull ruptures before main detonation
      if (
        this.playerSubBlastIndex < DECOMPRESSION_RUPTURE_TIMES.length &&
        this.playerDeathTimer >= DECOMPRESSION_RUPTURE_TIMES[this.playerSubBlastIndex]
      ) {
        const vent = DECOMPRESSION_VENTS[this.playerSubBlastIndex % DECOMPRESSION_VENTS.length];
        const cos = Math.cos(p.angle);
        const sin = Math.sin(p.angle);
        const rx = p.x + vent.x * cos - vent.y * sin;
        const ry = p.y + vent.x * sin + vent.y * cos;

        this.playerSubBlastIndex += 1;
        this.audio.playSubExplosion();
        this.vibrate(22);
        this.shakeIntensity = Math.max(this.shakeIntensity, 9);
        this.spawnShockwave(rx, ry, 58, PALETTE.coralBright, 2.2, 0.28, false);
        this.spawnBurst(rx, ry, 10, PALETTE.brass, 200, 3);
        for (let s = 0; s < 4; s++) {
          const a = this.rand() * Math.PI * 2;
          this.spawnParticle(
            rx,
            ry,
            Math.cos(a) * 165,
            Math.sin(a) * 165,
            5,
            0.45,
            PALETTE.ivory,
            0.93,
            'shard',
            0,
            a,
            (this.rand() - 0.5) * 14
          );
        }
      }

      // Phase 2: Main Astrolabic Supernova Detonation
      if (this.playerDeathTimer >= detonateAt) {
        this.playerDetonated = true;
        this.hitstopTimer = 0.075;
        this.shakeIntensity = 22;
        this.audio.playPlayerExplosion();
        this.vibrate([45, 30, 95]);
        this.spawnAstrolabeExplosion(p.x, p.y, PALETTE.brass, PALETTE.coral, 'supernova');
      }
    } else if (this.playerDeathTimer >= finishAt) {
      // Phase 3: Transition cleanly to Game Over summary (ensure save is cleared)
      this.playerDying = false;
      this.resetTimeScale();
      this.state = 'GAME_OVER';
      if (!this.isAutomatedTest()) {
        this.clearSavedGame();
      }
      this.finalizeCompletedRun();
      this.resetAutoQualityWindow(performance.now(), 2000);
      if (!this.isAutomatedTest()) {
        this.audio.setMusicPaused(false);
        this.audio.setMusicUpgradeLow(false);
        this.audio.stopMusic(1.5);
      }
      this.audio.playGameOver();
      this.emitHud();
    }
  }

  /** Entrada no portal magenta/dourado à frente, troca de bioma no clarão e saída pelo portal traseiro (1,7s curva + 1,3s assentar). */
  private updatePlayerBiomeJump(): void {
    const p = this.player;
    const t = this.biomeJumpT;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const smooth = (x: number) => x * x * (3 - 2 * x);
    p.vx = 0;
    p.vy = 0;
    p.recoil = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.3);

    if (t < BIOME_JUMP_PEAK_SEC) {
      // Entrada: alinha na frente do portal magenta/dourado e mergulha dentro dele.
      const entryAngle = this.biomeJumpEntryAngle;
      const turn = smooth(Math.min(1, t / 0.42));
      const dAng = Math.atan2(
        Math.sin(entryAngle - this.biomeJumpFromAngle),
        Math.cos(entryAngle - this.biomeJumpFromAngle)
      );
      p.angle = this.biomeJumpFromAngle + dAng * turn;
      const baseX = this.biomeJumpFromX + (cx - this.biomeJumpFromX) * turn;
      const baseY = this.biomeJumpFromY + (cy - this.biomeJumpFromY) * turn;
      const runRaw = Math.max(0, (t - 0.42) / (BIOME_JUMP_PEAK_SEC - 0.42));
      const dive = Math.pow(runRaw, 2.0);
      p.x = baseX + (this.biomeJumpEntryX - baseX) * dive;
      p.y = baseY + (this.biomeJumpEntryY - baseY) * dive;
      const shrink = runRaw < 0.55 ? 1 : Math.max(0.001, 1 - (runRaw - 0.55) / 0.45);
      p.scaleX = (1 + 0.85 * runRaw) * shrink;
      p.scaleY = Math.max(0.001, (1 - 0.25 * runRaw) * shrink);
      return;
    }

    const p0x = w * 0.16;
    const p0y = h * 0.79;
    const p1x = w * 0.27;
    const p1y = h * 0.745;
    const p2x = w * 0.5;
    const p2y = h * 0.52;

    if (t < BIOME_JUMP_ARRIVE_SEC) {
      // Escondida sob o clarão, pronta para emergir do portal de saída.
      p.x = p0x;
      p.y = p0y;
      p.angle = Math.atan2(p1y - p0y, p1x - p0x);
      p.scaleX = 0.001;
      p.scaleY = 0.001;
      return;
    }

    const grow = Math.min(1, 0.35 + ((t - BIOME_JUMP_ARRIVE_SEC) / 0.35) * 0.65);
    const stretch = 1 + 0.45 * (1 - Math.min(1, (t - BIOME_JUMP_ARRIVE_SEC) / 0.65));
    p.scaleX = grow * stretch;
    p.scaleY = grow;

    if (t < BIOME_JUMP_SETTLE_SEC) {
      const u = Math.min(1, Math.max(0, (t - BIOME_JUMP_ARRIVE_SEC) / BIOME_JUMP_CURVE_SEC));
      const sPar = 0.72 * u + 0.28 * (1 - Math.pow(1 - u, 2));
      const inv = 1 - sPar;
      p.x = inv * inv * p0x + 2 * inv * sPar * p1x + sPar * sPar * p2x;
      p.y = inv * inv * p0y + 2 * inv * sPar * p1y + sPar * sPar * p2y;
      const dx = 2 * inv * (p1x - p0x) + 2 * sPar * (p2x - p1x);
      const dy = 2 * inv * (p1y - p0y) + 2 * sPar * (p2y - p1y);
      p.angle = Math.atan2(dy, dx);
      return;
    }

    const u = Math.min(1, (t - BIOME_JUMP_SETTLE_SEC) / BIOME_JUMP_SETTLE_DUR_SEC);
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const inv = 1 - ease;
    const c2x = w * 0.53;
    const c2y = h * 0.506;
    p.x = inv * inv * p2x + 2 * inv * ease * c2x + ease * ease * cx;
    p.y = inv * inv * p2y + 2 * inv * ease * c2y + ease * ease * cy;
    const endAngleA = Math.atan2(p2y - p1y, p2x - p1x);
    p.angle = endAngleA + (-Math.PI / 2 - endAngleA) * smooth(u);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    // Durante o salto de bioma a nave é conduzida pelo jogo (sem controle, sem tiro, invulnerável).
    if (this.biomeJumpT >= 0 && !this.playerDying) {
      this.updatePlayerBiomeJump();
      return;
    }

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.fireTimer > 0) p.fireTimer = Math.max(0, p.fireTimer - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.dashBufferTimer > 0) p.dashBufferTimer = Math.max(0, p.dashBufferTimer - dt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 10);

    if (p.overdriveTimer > 0) {
      p.overdriveTimer -= dt;
      p.overdriveCharge = Math.max(0, (p.overdriveTimer / p.overdriveDuration) * 100);
      if (p.overdriveTimer <= 0) {
        p.overdriveTimer = 0;
        p.overdriveCharge = 0;
      }
    }

    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

    // Movement vector (deterministic bot in benchmark, keyboard + touch stick in normal play)
    let ix = 0;
    let iy = 0;
    let botWantsFire = false;
    let botAimAngle: number | null = null;

    if (this.isAutomatedTest()) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const zoom = Math.max(0.55, this.arenaZoom);
      const halfW = (this.width * 0.5) / zoom;
      const halfH = (this.height * 0.5) / zoom;
      const orbitRx = Math.max(90, halfW * 0.56);
      const orbitRy = Math.max(70, halfH * 0.52);
      const orbitAngle =
        (this.isolationActive ? this.isolationElapsedSec : this.benchmarkElapsedSec) * 0.72;
      let targetX = cx + Math.cos(orbitAngle) * orbitRx;
      let targetY = cy + Math.sin(orbitAngle) * orbitRy;

      // Steer toward nearby sparks while keeping inside safe orbit bounds
      let bestSparkDistSq = 380 * 380;
      let sparkTargetX = 0;
      let sparkTargetY = 0;
      let foundSpark = false;
      for (let i = 0; i < this.sparks.length; i++) {
        const s = this.sparks[i];
        const sdx = s.x - p.x;
        const sdy = s.y - p.y;
        const sd2 = sdx * sdx + sdy * sdy;
        const weighted = s.kind === 'repair' && p.hp < p.maxHp ? sd2 * 0.35 : sd2;
        if (
          weighted < bestSparkDistSq &&
          Math.abs(s.x - cx) < halfW * 0.85 &&
          Math.abs(s.y - cy) < halfH * 0.85
        ) {
          bestSparkDistSq = weighted;
          sparkTargetX = s.x;
          sparkTargetY = s.y;
          foundSpark = true;
        }
      }
      if (foundSpark) {
        targetX = targetX * 0.3 + sparkTargetX * 0.7;
        targetY = targetY * 0.3 + sparkTargetY * 0.7;
      }

      const mdx = targetX - p.x;
      const mdy = targetY - p.y;
      const mdLen = Math.hypot(mdx, mdy);
      if (mdLen > 6) {
        ix = mdx / mdLen;
        iy = mdy / mdLen;
      }

      // Aim at nearest active enemy and fire continuously
      let nearestEnemyDistSq = Number.POSITIVE_INFINITY;
      let aimX = targetX;
      let aimY = targetY;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const edx = e.x - p.x;
        const edy = e.y - p.y;
        const ed2 = edx * edx + edy * edy;
        if (ed2 < nearestEnemyDistSq) {
          nearestEnemyDistSq = ed2;
          aimX = e.x;
          aimY = e.y;
        }
      }
      botAimAngle = Math.atan2(aimY - p.y, aimX - p.x);
      botWantsFire = true;

      // Dash every ~4 s during benchmark
      this.benchmarkDashTimer -= dt;
      if (this.benchmarkDashTimer <= 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
        p.dashBufferTimer = 0.12;
        this.benchmarkDashTimer = 4.0;
      }
    } else {
      const kb = this.keyboardControls;
      if (this.isSlotHeld(kb.moveUp)) iy -= 1;
      if (this.isSlotHeld(kb.moveDown)) iy += 1;
      if (this.isSlotHeld(kb.moveLeft)) ix -= 1;
      if (this.isSlotHeld(kb.moveRight)) ix += 1;

      if (this.moveTouch) {
        ix += this.moveTouch.dx;
        iy += this.moveTouch.dy;
      }
    }

    const ilenSq = ix * ix + iy * iy;
    if (ilenSq > 1) {
      const ilen = Math.sqrt(ilenSq);
      ix /= ilen;
      iy /= ilen;
    }

    // Buffered Dash execution
    if (p.dashBufferTimer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashBufferTimer = 0;
      p.dashTimer = 0.16;
      p.dashCooldown = p.dashMaxCooldown;
      p.invulnTimer = Math.max(p.invulnTimer, 0.24);
      if (!this.isAutomatedTest()) {
        this.runDashesUsed += 1;
      }
      if (this.tutorialStep === 3) {
        this.tutorialStep = 0;
        this.tutorialMoveDist = 0;
        this.tutorialHits = 0;
        this.emitHud();
      }
      if (ilenSq > 0.0225) {
        const clampedLen = ilenSq > 1 ? 1 : Math.sqrt(ilenSq);
        p.dashDirX = ix / clampedLen;
        p.dashDirY = iy / clampedLen;
      } else {
        p.dashDirX = Math.cos(p.angle);
        p.dashDirY = Math.sin(p.angle);
      }
      p.scaleX = 1.38;
      p.scaleY = 0.72;
      this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
      this.audio.playDash();
      this.vibrate(14);
      this.spawnShockwave(p.x, p.y, 64, PALETTE.brass, 2, 0.28, false);
      this.spawnBurst(p.x, p.y, 12, PALETTE.brass, 170, 2.8);
      if (this.getUpgradeLevel('reaperCore') > 0) {
        const shardDmg = 1.2 * (1 + 0.25 * this.getUpgradeLevel('damage'));
        const shardSpeed = 620;
        const pierce = this.getUpgradeLevel('piercing') + this.getUpgradeLevel('prismLens');
        // AoE shockwave pulse around Solaris on dash
        const aoeR = 88;
        this.spawnShockwave(p.x, p.y, aoeR, PALETTE.teal, 2.6, 0.3, false);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const foe = this.enemies[j];
          if (!foe) continue;
          const fdx = foe.x - p.x;
          const fdy = foe.y - p.y;
          const hitR = aoeR + foe.radius;
          if (fdx * fdx + fdy * fdy <= hitR * hitR) {
            foe.hp -= shardDmg * 1.15;
            foe.hitFlash = 0.1;
            if (foe.hp <= 0) {
              this.destroyEnemy(j);
            }
          }
        }
        for (let s = 0; s < 4; s++) {
          const sa = p.angle + (s * Math.PI) / 2 + Math.PI / 4;
          this.spawnBullet(
            p.x + Math.cos(sa) * 16,
            p.y + Math.sin(sa) * 16,
            Math.cos(sa) * shardSpeed,
            Math.sin(sa) * shardSpeed,
            4.5,
            shardDmg,
            true,
            0.9,
            PALETTE.teal,
            pierce + 1
          );
        }
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpeed = 860;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;

      const dashTrailLvl = this.getUpgradeLevel('dashTrail');
      if (dashTrailLvl > 0) {
        this.dashTrailSpawnAccum += dt;
        while (this.dashTrailSpawnAccum >= 0.026) {
          this.dashTrailSpawnAccum -= 0.026;
          this.spawnDashTrailNode(p.x, p.y, dashTrailLvl);
        }
      }

      this.spawnParticle(
        p.x + (this.rand() - 0.5) * 10,
        p.y + (this.rand() - 0.5) * 10,
        -p.dashDirX * 80,
        -p.dashDirY * 80,
        3.2,
        0.22,
        PALETTE.brass,
        0.9,
        'spark'
      );
    } else {
      this.dashTrailSpawnAccum = 0;
      const shipSpeedMult = SHIP_DEFS[this.getActiveShipId()].stats.speedMult;
      const speedBoost = shipSpeedMult * (1 + 0.06 * this.getUpgradeLevel('moveSpeed'));
      const accel = 1950 * speedBoost;
      p.vx += ix * accel * dt;
      p.vy += iy * accel * dt;

      const damping = Math.pow(0.00075, dt);
      p.vx *= damping;
      p.vy *= damping;

      const maxSpeed = (p.overdriveTimer > 0 ? 410 : 350) * speedBoost;
      const spdSq = p.vx * p.vx + p.vy * p.vy;
      if (spdSq > maxSpeed * maxSpeed) {
        const spd = Math.sqrt(spdSq);
        p.vx = (p.vx / spd) * maxSpeed;
        p.vy = (p.vy / spd) * maxSpeed;
      }
    }

    const prevPx = p.x;
    const prevPy = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (this.tutorialStep === 1) {
      this.tutorialMoveDist += Math.hypot(p.x - prevPx, p.y - prevPy);
      if (this.tutorialMoveDist >= 160) {
        this.tutorialStep = 2;
        this.tutorialHits = 0;
        this.emitHud();
      }
    }

    // Unbounded free flight in open space (no perimeter walls).
    // Convert screen-space mouse pointer into expanded world-space coordinates for accurate aiming.
    const worldMouseX = (this.mouseX - this.width * 0.5) / this.arenaZoom + this.width * 0.5;
    const worldMouseY = (this.mouseY - this.height * 0.5) / this.arenaZoom + this.height * 0.5;

    // Aiming: bot aim in benchmark > right touch stick > mouse cursor > movement direction
    if (botAimAngle !== null) {
      p.angle = botAimAngle;
    } else if (this.aimTouch && (this.aimTouch.dx !== 0 || this.aimTouch.dy !== 0)) {
      p.angle = Math.atan2(this.aimTouch.dy, this.aimTouch.dx);
    } else if (this.mouseMovedRecently) {
      p.angle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
    } else if (ilenSq > 0.01) {
      p.angle = Math.atan2(iy, ix);
    }

    if (this.effectiveQuality !== 'low' && ilenSq > 0.01 && p.dashTimer <= 0 && this.rand() < 0.6) {
      const backX = p.x - Math.cos(p.angle) * 20;
      const backY = p.y - Math.sin(p.angle) * 20;
      const skinDef = SKIN_DEFS[this.getActiveSkinId()];
      const thrusterDef = THRUSTER_COLOR_DEFS[this.getActiveThrusterColor()];
      const thrusterCore = thrusterDef.coreColor ?? skinDef.trailColor;
      const thrusterGlow = thrusterDef.glowColor ?? skinDef.comboGlowColor;
      this.spawnParticle(
        backX + (this.rand() - 0.5) * 4,
        backY + (this.rand() - 0.5) * 4,
        -ix * 90 + (this.rand() - 0.5) * 30,
        -iy * 90 + (this.rand() - 0.5) * 30,
        2.1,
        0.2,
        p.overdriveTimer > 0 ? thrusterGlow : thrusterCore,
        0.9,
        'spark'
      );
    }

    // Shooting
    const wantsFire =
      botWantsFire || this.isSlotHeld(this.keyboardControls.shoot) || this.aimTouch !== null;
    if (wantsFire && p.fireTimer <= 0) {
      const isOverdrive = p.overdriveTimer > 0;
      const fireRateLvl = this.getUpgradeLevel('fireRate');
      const hydraLvl = this.getUpgradeLevel('hydraFangs');
      const sentinelLvl = this.getUpgradeLevel('sentinelBastion');
      const prismLvl = this.getUpgradeLevel('prismLens');
      const salvoLvl = this.getUpgradeLevel('dreadnoughtSalvo');
      const shipId = this.getActiveShipId();
      const shipDef = SHIP_DEFS[shipId];
      const skinDef = SKIN_DEFS[this.getActiveSkinId()];
      p.fireTimer =
        (isOverdrive ? 0.115 : 0.155) *
        shipDef.stats.fireRateMult *
        Math.pow(0.88, fireRateLvl) *
        (hydraLvl > 0 ? 0.88 : 1);
      p.recoil = 1;
      p.scaleX = 0.88;
      p.scaleY = 1.12;

      const muzzleX = p.x + Math.cos(p.angle) * 22;
      const muzzleY = p.y + Math.sin(p.angle) * 22;
      const bulletSpeed = (isOverdrive ? 820 : 740) * (sentinelLvl > 0 ? 1.12 : 1);
      const bulletDamage =
        1 * (1 + 0.25 * this.getUpgradeLevel('damage') + 0.15 * prismLvl + 0.2 * hydraLvl);
      const pierceCount =
        this.getUpgradeLevel('piercing') + prismLvl + shipDef.stats.pierceBonus;
      const multiLvl = this.getUpgradeLevel('multiShot');

      const bulletRadius = isOverdrive ? 4.5 : 4;
      const bulletColor = isOverdrive ? skinDef.comboGlowColor : PALETTE.brass;
      if (shipId === 'PRISMA') {
        const volley = computePrismaVolley(multiLvl, isOverdrive, bulletDamage);
        const half = (volley.count - 1) * 0.5;
        for (let k = 0; k < volley.count; k++) {
          const offset = k - half;
          const a = p.angle + offset * volley.spreadStep;
          const isSide = Math.abs(offset) > 0.01;
          this.spawnBullet(
            muzzleX,
            muzzleY,
            Math.cos(a) * bulletSpeed,
            Math.sin(a) * bulletSpeed,
            bulletRadius,
            volley.damagePerBullet,
            true,
            1.3,
            isSide ? skinDef.trailColor : bulletColor,
            pierceCount,
            undefined,
            isSide
          );
        }
      } else if (isOverdrive) {
        const odCount = multiLvl >= 2 ? 5 : multiLvl === 1 ? 4 : 3;
        const odHalf = (odCount - 1) * 0.5;
        const odStep = odCount === 5 ? 0.11 : odCount === 4 ? 0.12 : 0.14;
        for (let k = 0; k < odCount; k++) {
          const offset = k - odHalf;
          const a = p.angle + offset * odStep;
          this.spawnBullet(
            muzzleX,
            muzzleY,
            Math.cos(a) * bulletSpeed,
            Math.sin(a) * bulletSpeed,
            bulletRadius,
            bulletDamage,
            true,
            1.3,
            bulletColor,
            pierceCount,
            undefined,
            Math.abs(offset) > 0.01
          );
        }
      } else if (multiLvl === 1) {
        const perpX = -Math.sin(p.angle) * 7;
        const perpY = Math.cos(p.angle) * 7;
        const bvx = Math.cos(p.angle) * bulletSpeed;
        const bvy = Math.sin(p.angle) * bulletSpeed;
        this.spawnBullet(muzzleX + perpX, muzzleY + perpY, bvx, bvy, bulletRadius, bulletDamage, true, 1.3, bulletColor, pierceCount);
        this.spawnBullet(muzzleX - perpX, muzzleY - perpY, bvx, bvy, bulletRadius, bulletDamage, true, 1.3, bulletColor, pierceCount);
      } else if (multiLvl >= 2) {
        for (let k = -1; k <= 1; k++) {
          const a = p.angle + k * 0.095;
          this.spawnBullet(
            muzzleX,
            muzzleY,
            Math.cos(a) * bulletSpeed,
            Math.sin(a) * bulletSpeed,
            bulletRadius,
            bulletDamage,
            true,
            1.3,
            bulletColor,
            pierceCount,
            undefined,
            k !== 0
          );
        }
      } else {
        this.spawnBullet(
          muzzleX,
          muzzleY,
          Math.cos(p.angle) * bulletSpeed,
          Math.sin(p.angle) * bulletSpeed,
          bulletRadius,
          bulletDamage,
          true,
          1.3,
          bulletColor,
          pierceCount
        );
      }
      if (salvoLvl > 0) {
        for (let s = -1; s <= 1; s += 2) {
          const a = p.angle + s * 0.24;
          this.spawnBullet(
            muzzleX,
            muzzleY,
            Math.cos(a) * bulletSpeed,
            Math.sin(a) * bulletSpeed,
            bulletRadius,
            bulletDamage * 0.9,
            true,
            1.2,
            PALETTE.coralBright,
            pierceCount
          );
        }
      }

      this.audio.playShoot(isOverdrive, this.getActiveShipId());
      if (this.effectiveQuality !== 'low') {
        this.spawnParticle(
          muzzleX,
          muzzleY,
          Math.cos(p.angle) * 120 + (this.rand() - 0.5) * 60,
          Math.sin(p.angle) * 120 + (this.rand() - 0.5) * 60,
          2.4,
          0.12,
          PALETTE.ivory,
          0.85,
          'spark'
        );
      }
    }
  }

  private spawnDashTrailNode(x: number, y: number, level: number): void {
    const slot = this.dashTrailPool[this.dashTrailCursor];
    this.dashTrailCursor = (this.dashTrailCursor + 1) % DASH_TRAIL_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 18 + level * 4;
    slot.maxLife = 0.72 + level * 0.18;
    slot.life = slot.maxLife;
    slot.damage = 0.9 * level * (1 + 0.25 * this.getUpgradeLevel('damage'));
  }

  private updateDashTrails(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
      const node = this.dashTrailPool[i];
      if (!node.active) continue;
      node.life -= dt;
      if (node.life <= 0) {
        node.active = false;
      } else {
        anyActive = true;
      }
    }
    if (!anyActive) return;

    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (!e) continue;
      if (e.dashHitCooldown && e.dashHitCooldown > 0) continue;
      for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
        const node = this.dashTrailPool[i];
        if (!node.active) continue;
        const dx = e.x - node.x;
        const dy = e.y - node.y;
        const hitR = e.radius + node.radius * 0.85;
        if (dx * dx + dy * dy < hitR * hitR) {
          e.hp -= node.damage;
          e.hitFlash = 0.085;
          e.dashHitCooldown = 0.22;
          this.spawnBurst(e.x, e.y, 4, '#3EC1B0', 120, 2.2, false);
          if (e.hp <= 0) {
            this.destroyEnemy(j);
          } else {
            this.audio.playHit(
              e.type === 'BASTION' ||
                e.type === 'AEGIS' ||
                e.type === 'MINI_BOSS' ||
                e.type === 'BOSS'
            );
          }
          break;
        }
      }
    }
  }

  private computeDashMaxCooldown(): number {
    const shipMult = SHIP_DEFS[this.getActiveShipId()].stats.dashCooldownMult;
    const base = 1.3 * shipMult * Math.pow(0.85, this.getUpgradeLevel('dashCooldown'));
    return this.getUpgradeLevel('reaperCore') > 0 ? base * 0.75 : base;
  }

  private computeOverdriveDuration(): number {
    const base = 5.5 * (1 + 0.5 * this.getUpgradeLevel('overdrivePlus'));
    return this.getUpgradeLevel('eclipseSingularity') > 0 ? base * 1.25 : base;
  }

  private getMaxLiveEnemiesForQuality(): number {
    if (this.effectiveQuality === 'low') return BOSS_LOW_QUALITY_MAX_ENEMIES;
    if (this.effectiveQuality === 'medium') return BOSS_MEDIUM_QUALITY_MAX_ENEMIES;
    return BOSS_HIGH_QUALITY_MAX_ENEMIES;
  }

  private getBossCycle(waveNum: number): number {
    if (waveNum % 5 !== 0) return 0;
    const isMain = waveNum % 10 === 0;
    const tier = isMain
      ? Math.max(0, Math.floor(waveNum / 10) - 1)
      : Math.max(0, Math.floor((waveNum / 5 - 1) / 2));
    return Math.floor(tier / 3);
  }

  private getBossBulletSpeedMult(): number {
    const cycle = this.getBossCycle(this.wave);
    return Math.min(BOSS_CYCLE_BULLET_SPEED_CAP, 1 + BOSS_CYCLE_BULLET_SPEED_BONUS * cycle);
  }

  private scalePatternCount(desiredCount: number): number {
    const avail = this.freeBullets.length;
    if (avail <= 0) return 0;
    const scaled =
      this.effectiveQuality === 'low'
        ? Math.max(1, Math.floor(desiredCount * BOSS_LOW_QUALITY_BULLET_MULT))
        : desiredCount;
    return Math.min(scaled, avail);
  }

  private patternFan(
    e: Enemy,
    desiredCount: number,
    halfSpread: number,
    speed: number,
    radius = 5.5,
    life = 3.0,
    color: string = PALETTE.coral,
    angleOverride?: number
  ): void {
    const count = this.scalePatternCount(desiredCount);
    if (count <= 0) return;
    const baseAngle = angleOverride ?? e.targetAngle;
    this.firePoolSafeFan(
      e.x,
      e.y,
      baseAngle,
      count,
      halfSpread,
      speed * this.getBossBulletSpeedMult(),
      radius,
      life,
      color,
      e.radius,
      e.type
    );
  }

  private patternRing(
    e: Enemy,
    desiredCount: number,
    speed: number,
    offsetAngle: number,
    radius = 6,
    life = 3.2,
    color: string = PALETTE.coralBright
  ): void {
    const count = this.scalePatternCount(desiredCount);
    if (count <= 0) return;
    const spd = speed * this.getBossBulletSpeedMult();
    const step = (Math.PI * 2) / count;
    for (let k = 0; k < count; k++) {
      const a = offsetAngle + k * step;
      this.spawnBullet(
        e.x + Math.cos(a) * e.radius,
        e.y + Math.sin(a) * e.radius,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        radius,
        1,
        false,
        life,
        color,
        0,
        e.type
      );
    }
  }

  private patternSpiral(
    e: Enemy,
    t: number,
    arms: number,
    speed: number,
    radius = 5.5,
    life = 3.4,
    color: string = PALETTE.cyanBright
  ): void {
    const count = this.scalePatternCount(arms);
    if (count <= 0) return;
    const spd = speed * this.getBossBulletSpeedMult();
    const step = (Math.PI * 2) / count;
    for (let k = 0; k < count; k++) {
      const a = t + k * step;
      this.spawnBullet(
        e.x + Math.cos(a) * e.radius,
        e.y + Math.sin(a) * e.radius,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        radius,
        1,
        false,
        life,
        color,
        0,
        e.type
      );
    }
  }

  private patternAimed(
    e: Enemy,
    speed: number,
    radius = 14,
    life = 3.8,
    color: string = PALETTE.coralBright,
    originX?: number,
    originY?: number,
    angleOverride?: number
  ): void {
    if (this.freeBullets.length <= 0) return;
    const ox = originX ?? e.x;
    const oy = originY ?? e.y;
    const a = angleOverride ?? e.targetAngle;
    const spd = speed * this.getBossBulletSpeedMult();
    const offset = originX !== undefined ? 12 : e.radius;
    this.spawnBullet(
      ox + Math.cos(a) * offset,
      oy + Math.sin(a) * offset,
      Math.cos(a) * spd,
      Math.sin(a) * spd,
      radius,
      1,
      false,
      life,
      color,
      0,
      e.type
    );
  }

  private patternDashLunge(e: Enemy, speed: number, color: string): void {
    e.vx = Math.cos(e.targetAngle) * speed;
    e.vy = Math.sin(e.targetAngle) * speed;
    this.spawnBurst(e.x, e.y, 12, color, 190, 3.0, true);
    this.spawnShockwave(e.x, e.y, Math.max(72, e.radius * 1.8), color, 2.6, 0.32, false);
  }

  private patternRain(e: Enemy, desiredCount: number, speed: number, color: string): void {
    const count = this.scalePatternCount(desiredCount);
    if (count <= 0) return;
    const spd = speed * this.getBossBulletSpeedMult();
    const zoom = Math.max(0.6, this.arenaZoom);
    const halfW = (this.width * 0.45) / zoom;
    const topY = this.player.y - (this.height * 0.48) / zoom;
    const startX = this.player.x - halfW;
    const spanW = halfW * 2;
    for (let k = 0; k < count; k++) {
      const frac = count === 1 ? 0.5 : k / (count - 1);
      const bx = startX + frac * spanW + (this.erand(e) - 0.5) * 48;
      const by = topY - this.erand(e) * 45;
      const driftX = (this.erand(e) - 0.5) * 38;
      this.spawnBullet(bx, by, driftX, spd, 6.5, 1, false, 4.8, color, 0, e.type);
    }
  }

  private checkEclipseLaserHit(e: Enemy, beamAngle: number): boolean {
    if (this.player.invulnTimer > 0 || this.playerDying) return false;
    const cosA = Math.cos(beamAngle);
    const sinA = Math.sin(beamAngle);
    const px = this.player.x - e.x;
    const py = this.player.y - e.y;
    const proj = px * cosA + py * sinA;
    if (proj < e.radius * 0.5 || proj > ECLIPSE_LASER_LENGTH) return false;
    const perp = Math.abs(-px * sinA + py * cosA);
    return perp <= ECLIPSE_LASER_HALF_WIDTH + this.player.radius - 3;
  }

  private getBossAttackKind(phase: number, step: number): 0 | 1 | 2 | 3 {
    // Dreadnought table: 0 = 7-shot fan, 1 = 12-shot ring, 2 = dash lunge, 3 = large Bastion orb
    if (phase === 1) {
      return step % 2 === 0 ? 0 : 3;
    }
    if (phase === 2) {
      const m = step % 3;
      return m === 0 ? 0 : m === 1 ? 1 : 3;
    }
    const m = step % 3;
    return m === 0 ? 2 : m === 1 ? 1 : 0;
  }

  private firePoolSafeFan(
    cx: number,
    cy: number,
    baseAngle: number,
    desiredCount: number,
    halfSpread: number,
    speed: number,
    radius: number,
    life: number,
    color: string,
    offsetDist: number,
    sourceType?: EnemyType
  ): void {
    const avail = this.freeBullets.length;
    if (avail <= 0) return;
    const count = Math.min(desiredCount, avail);
    if (count === 1) {
      this.spawnBullet(
        cx + Math.cos(baseAngle) * offsetDist,
        cy + Math.sin(baseAngle) * offsetDist,
        Math.cos(baseAngle) * speed,
        Math.sin(baseAngle) * speed,
        radius,
        1,
        false,
        life,
        color,
        0,
        sourceType
      );
      return;
    }
    for (let k = 0; k < count; k++) {
      const t = k / (count - 1);
      const a = baseAngle + (t * 2 - 1) * halfSpread;
      this.spawnBullet(
        cx + Math.cos(a) * offsetDist,
        cy + Math.sin(a) * offsetDist,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        radius,
        1,
        false,
        life,
        color,
        0,
        sourceType
      );
    }
  }

  private updateWaveSpawner(dt: number): void {
    if (this.bossDeathTimer > 0) return;
    if (
      !this.isAutomatedTest() &&
      this.wave % 5 !== 0 &&
      this.activeModifiers.includes('sparkRain')
    ) {
      this.goldenShowerTimer -= dt;
      if (this.goldenShowerTimer <= 0) {
        this.goldenShowerTimer = 4.2;
        this.spawnGoldenSparkShower(2);
      }
    }
    if (this.waveSpawnQueue.length > 0) {
      const liveCap =
        this.wave % 5 === 0
          ? Math.min(this.getMaxLiveEnemies(), this.getMaxLiveEnemiesForQuality())
          : this.getMaxLiveEnemies();
      if (this.enemies.length >= liveCap) {
        return;
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextType = this.waveSpawnQueue.shift()!;
        this.spawnEnemy(nextType);
        if (this.benchmarkActive && this.benchmarkPhaseStage <= 1) {
          this.spawnTimer = 0.05;
        } else {
          const baseInterval =
            this.wave < 10
              ? Math.max(0.74, 1.28 - (this.wave - 1) * 0.065)
              : Math.max(0.32, 0.56 - (this.wave - 10) * 0.028);
          const fastWavesMult = this.activeModifiers.includes('fastWaves') ? 1 / 1.18 : 1;
          this.spawnTimer = baseInterval * fastWavesMult * (0.78 + this.grand() * 0.42);
        }
      }
    } else if (this.enemies.length === 0 && !this.isAutomatedTest()) {
      const nextWave = this.gameMode === 'bossRush' ? this.wave + 5 : this.wave + 1;
      if (this.waveCooldown <= 0) {
        this.waveCooldown = 1.25;
        this.audio.playWaveClear();
        this.addScore(150 * this.wave, this.player.x, this.player.y - 26);
        this.spawnShockwave(this.player.x, this.player.y, 180, PALETTE.teal, 2.5, 0.5, true);
        if (this.player.hp === 1) {
          this.tryUnlockMidRunAchievement('survivor');
        }
        if (nextWave % 5 === 0) {
          this.audio.preloadMusic('boss');
          this.ensureBossSpriteLoaded(getBossKindForWave(nextWave));
        }
      } else {
        this.waveCooldown -= dt;
        if (this.waveCooldown <= 0) {
          this.prepareWave(nextWave);
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const px = this.player.x;
    const py = this.player.y;
    const highIntensity = this.wave >= 10;
    const fastWavesMult = this.activeModifiers.includes('fastWaves') ? 1.18 : 1;
    const speedMult =
      (highIntensity
        ? 1.22 + Math.min(0.68, (this.wave - 10) * 0.05)
        : 0.88 + (this.wave - 1) * 0.025) * fastWavesMult;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.dashHitCooldown && e.dashHitCooldown > 0) {
        e.dashHitCooldown = Math.max(0, e.dashHitCooldown - dt);
      }
      if (e.bossContactCooldown && e.bossContactCooldown > 0) {
        e.bossContactCooldown = Math.max(0, e.bossContactCooldown - dt);
      }
      e.spin +=
        dt *
        (e.type === 'BASTION' ||
        e.type === 'AEGIS' ||
        e.type === 'MINI_BOSS' ||
        e.type === 'BOSS'
          ? 1.1
          : 2.1);

      const dx = px - e.x;
      const dy = py - e.y;
      const d2 = dx * dx + dy * dy;
      const angleToPlayer = Math.atan2(dy, dx);

      if (e.type === 'SCOUT' || e.type === 'MINI_SCOUT') {
        const dist = Math.sqrt(d2) || 1;
        const speed = (e.type === 'MINI_SCOUT' ? 215 : 155) * speedMult;
        const targetVx = (dx / dist) * speed;
        const targetVy = (dy / dist) * speed;
        e.vx += (targetVx - e.vx) * Math.min(1, dt * 4.2);
        e.vy += (targetVy - e.vy) * Math.min(1, dt * 4.2);
        e.angle = Math.atan2(e.vy, e.vx);
      } else if (e.type === 'WRAITH') {
        const dist = Math.sqrt(d2) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const weave = Math.sin(e.spin * 1.45 + e.id * 1.3) * 0.45;
        const speed = 195 * speedMult;
        const targetVx = (nx - ny * weave) * speed;
        const targetVy = (ny + nx * weave) * speed;
        e.vx += (targetVx - e.vx) * Math.min(1, dt * 4.6);
        e.vy += (targetVy - e.vy) * Math.min(1, dt * 4.6);
        e.angle = Math.atan2(e.vy, e.vx);
      } else if (e.type === 'SPLITTER') {
        const dist = Math.sqrt(d2) || 1;
        const speed = 105 * speedMult;
        e.vx += ((dx / dist) * speed - e.vx) * Math.min(1, dt * 2.5);
        e.vy += ((dy / dist) * speed - e.vy) * Math.min(1, dt * 2.5);
        e.angle = angleToPlayer;
      } else if (e.type === 'PRISM') {
        const dist = Math.sqrt(d2) || 1;
        const desiredDist = 215;
        const radial = dist > desiredDist ? 1 : dist < 130 ? -0.5 : 0.15;
        const tangX = -dy / dist;
        const tangY = dx / dist;
        const speed = 115 * speedMult;
        const tvx = ((dx / dist) * radial + tangX * 0.65) * speed;
        const tvy = ((dy / dist) * radial + tangY * 0.65) * speed;
        e.vx += (tvx - e.vx) * Math.min(1, dt * 3.0);
        e.vy += (tvy - e.vy) * Math.min(1, dt * 3.0);
        e.angle = angleToPlayer;

        if (e.aiState === 'APPROACH') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d2 < 520 * 520) {
            e.aiState = 'WINDUP';
            e.aiTimer = 0.62;
            this.audio.playTelegraph();
          }
        } else if (e.aiState === 'WINDUP') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const pat = (e.patternIndex ?? 0) % 2;
            const baseAng = pat * (Math.PI / 4);
            const boltSpeed = 235 * Math.min(1.28, speedMult);
            for (let k = 0; k < 4; k++) {
              if (this.freeBullets.length <= 0) break;
              const a = baseAng + (k * Math.PI) / 2;
              this.spawnBullet(
                e.x + Math.cos(a) * e.radius,
                e.y + Math.sin(a) * e.radius,
                Math.cos(a) * boltSpeed,
                Math.sin(a) * boltSpeed,
                5.5,
                1,
                false,
                2.8,
                PALETTE.cyanBright,
                0,
                e.type
              );
            }
            this.spawnShockwave(e.x, e.y, 56, PALETTE.cyanBright, 2, 0.24, false);
            e.patternIndex = pat + 1;
            e.aiState = 'APPROACH';
            e.aiTimer = 1.65 + this.erand(e) * 0.75;
          }
        }
      } else if (e.type === 'STRIKER') {
        if (e.aiState === 'APPROACH') {
          const dist = Math.sqrt(d2) || 1;
          const speed = 135 * speedMult;
          e.vx += ((dx / dist) * speed - e.vx) * Math.min(1, dt * 3.5);
          e.vy += ((dy / dist) * speed - e.vy) * Math.min(1, dt * 3.5);
          e.angle = angleToPlayer;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d2 < 440 * 440) {
            e.aiState = 'WINDUP';
            e.aiTimer = highIntensity ? 0.52 : 0.68;
            e.targetAngle = angleToPlayer;
            this.audio.playTelegraph();
          }
        } else if (e.aiState === 'WINDUP') {
          e.vx *= Math.pow(0.01, dt);
          e.vy *= Math.pow(0.01, dt);
          if (e.aiTimer > 0.25) {
            e.targetAngle = angleToPlayer;
          }
          e.angle = e.targetAngle;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'ACTION';
            e.aiTimer = 0.42;
            const lungeSpeed = 560 * Math.min(1.36, speedMult);
            e.vx = Math.cos(e.targetAngle) * lungeSpeed;
            e.vy = Math.sin(e.targetAngle) * lungeSpeed;
            this.spawnBurst(e.x, e.y, 8, PALETTE.coral, 140, 2.5);
          }
        } else if (e.aiState === 'ACTION') {
          e.aiTimer -= dt;
          if (this.erand(e) < 0.7) {
            this.spawnParticle(e.x, e.y, -e.vx * 0.15, -e.vy * 0.15, 2.6, 0.2, PALETTE.coral, 0.9, 'spark');
          }
          if (e.aiTimer <= 0) {
            e.aiState = 'COOLDOWN';
            e.aiTimer = highIntensity ? 0.55 : 0.78;
          }
        } else {
          e.vx *= Math.pow(0.04, dt);
          e.vy *= Math.pow(0.04, dt);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'APPROACH';
            e.aiTimer = (highIntensity ? 0.9 : 1.25) + this.erand(e) * 0.8;
          }
        }
      } else if (e.type === 'LANCER') {
        if (e.aiState === 'APPROACH') {
          const dist = Math.sqrt(d2) || 1;
          const desiredDist = 290;
          const radial = dist > desiredDist ? 1 : dist < 170 ? -0.45 : 0.25;
          const tangX = -dy / dist;
          const tangY = dx / dist;
          const speed = 148 * speedMult;
          const strafeDir = e.id % 2 === 0 ? 0.55 : -0.55;
          e.vx += (((dx / dist) * radial + tangX * strafeDir) * speed - e.vx) * Math.min(1, dt * 3.6);
          e.vy += (((dy / dist) * radial + tangY * strafeDir) * speed - e.vy) * Math.min(1, dt * 3.6);
          e.angle = angleToPlayer;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d2 < 540 * 540) {
            e.aiState = 'WINDUP';
            e.aiTimer = 0.54;
            e.targetAngle = angleToPlayer;
            this.audio.playTelegraph();
          }
        } else if (e.aiState === 'WINDUP') {
          e.vx *= Math.pow(0.015, dt);
          e.vy *= Math.pow(0.015, dt);
          if (e.aiTimer > 0.2) {
            e.targetAngle = angleToPlayer;
          }
          e.angle = e.targetAngle;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const shotSpeed = 415 * Math.min(1.32, speedMult);
            const perpX = -Math.sin(e.targetAngle) * 7.5;
            const perpY = Math.cos(e.targetAngle) * 7.5;
            const muzzleX = e.x + Math.cos(e.targetAngle) * e.radius;
            const muzzleY = e.y + Math.sin(e.targetAngle) * e.radius;
            if (this.freeBullets.length > 0) {
              this.spawnBullet(
                muzzleX + perpX,
                muzzleY + perpY,
                Math.cos(e.targetAngle) * shotSpeed,
                Math.sin(e.targetAngle) * shotSpeed,
                4.8,
                1,
                false,
                2.5,
                PALETTE.coralBright,
                0,
                e.type
              );
            }
            if (this.freeBullets.length > 0) {
              this.spawnBullet(
                muzzleX - perpX,
                muzzleY - perpY,
                Math.cos(e.targetAngle) * shotSpeed,
                Math.sin(e.targetAngle) * shotSpeed,
                4.8,
                1,
                false,
                2.5,
                PALETTE.violet,
                0,
                e.type
              );
            }
            e.vx = -Math.cos(e.targetAngle) * 145;
            e.vy = -Math.sin(e.targetAngle) * 145;
            e.aiState = 'ACTION';
            e.aiTimer = 0.28;
            this.spawnBurst(muzzleX, muzzleY, 7, PALETTE.coralBright, 150, 2.2);
          }
        } else if (e.aiState === 'ACTION') {
          e.vx *= Math.pow(0.08, dt);
          e.vy *= Math.pow(0.08, dt);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'COOLDOWN';
            e.aiTimer = 0.62;
          }
        } else {
          e.vx *= Math.pow(0.05, dt);
          e.vy *= Math.pow(0.05, dt);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'APPROACH';
            e.aiTimer = 1.05 + this.erand(e) * 0.75;
          }
        }
      } else if (e.type === 'BASTION') {
        const dist = Math.sqrt(d2) || 1;
        const desiredDist = 270;
        const radial = dist > desiredDist ? 1 : -0.45;
        const speed = 95 * speedMult;
        const tangX = -dy / dist;
        const tangY = dx / dist;
        const tvx = ((dx / dist) * radial + tangX * 0.7) * speed;
        const tvy = ((dy / dist) * radial + tangY * 0.7) * speed;
        e.vx += (tvx - e.vx) * Math.min(1, dt * 2.5);
        e.vy += (tvy - e.vy) * Math.min(1, dt * 2.5);
        e.angle = angleToPlayer;

        if (e.aiState === 'APPROACH') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d2 < 560 * 560) {
            e.aiState = 'WINDUP';
            e.aiTimer = highIntensity ? 0.68 : 0.82;
            this.audio.playTelegraph();
          }
        } else if (e.aiState === 'WINDUP') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const orbSpeed = 215 * Math.min(1.32, speedMult);
            this.spawnBullet(
              e.x + Math.cos(angleToPlayer) * e.radius,
              e.y + Math.sin(angleToPlayer) * e.radius,
              Math.cos(angleToPlayer) * orbSpeed,
              Math.sin(angleToPlayer) * orbSpeed,
              14,
              1,
              false,
              3.6,
              PALETTE.coralBright,
              0,
              e.type
            );
            this.spawnShockwave(e.x, e.y, 58, PALETTE.coral, 2, 0.25, false);
            e.aiState = 'APPROACH';
            e.aiTimer = (highIntensity ? 1.65 : 2.25) + this.erand(e) * 0.85;
          }
        }
      } else if (e.type === 'AEGIS') {
        const dist = Math.sqrt(d2) || 1;
        const desiredDist = 300;
        const radial = dist > desiredDist ? 1 : -0.4;
        const speed = 102 * speedMult;
        const tangX = -dy / dist;
        const tangY = dx / dist;
        const tvx = ((dx / dist) * radial + tangX * 0.65) * speed;
        const tvy = ((dy / dist) * radial + tangY * 0.65) * speed;
        e.vx += (tvx - e.vx) * Math.min(1, dt * 2.5);
        e.vy += (tvy - e.vy) * Math.min(1, dt * 2.5);
        e.angle = angleToPlayer;

        if (e.aiState === 'APPROACH') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d2 < 600 * 600) {
            e.aiState = 'WINDUP';
            e.aiTimer = 0.72;
            this.audio.playTelegraph();
          }
        } else if (e.aiState === 'WINDUP') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const orbSpeed = 245 * Math.min(1.3, speedMult);
            this.firePoolSafeFan(
              e.x,
              e.y,
              angleToPlayer,
              1,
              0,
              orbSpeed,
              9,
              3.4,
              PALETTE.coralBright,
              e.radius
            );
            this.spawnShockwave(e.x, e.y, 64, PALETTE.brass, 2.2, 0.28, false);
            e.aiState = 'APPROACH';
            e.aiTimer = 1.7 + this.erand(e) * 0.8;
          }
        }
      } else if (e.type === 'MINI_BOSS' || e.type === 'BOSS') {
        const bKind: BossKind =
          e.bossKind ?? (e.type === 'BOSS' ? 'DREADNOUGHT' : 'SENTINEL');
        const isMain = isMainBossKind(bKind);
        const hpRatio = e.hp / Math.max(1, e.maxHp);
        const phase = isMain
          ? hpRatio <= 0.33
            ? 3
            : hpRatio <= 0.66
              ? 2
              : 1
          : hpRatio <= 0.5
            ? 2
            : 1;
        e.phase = phase;
        if (phase > (e.lastPhaseFx ?? 1)) {
          e.lastPhaseFx = phase;
          const bColor = BOSS_PALETTE_COLOR[bKind];
          this.spawnShockwave(e.x, e.y, isMain ? 130 : 88, bColor, 2.8, 0.45, true);
          e.hitFlash = Math.max(e.hitFlash, 0.14);
          this.phaseShakeTimer = Math.max(this.phaseShakeTimer, isMain ? 0.3 : 0.18);
          this.audio.playTelegraph();
          // One-time phase summons
          const cap = this.getMaxLiveEnemiesForQuality();
          if (bKind === 'PRISM_MOTHER' && phase >= 2 && (e.bossSubStep ?? 0) === 0) {
            e.bossSubStep = 1;
            for (let s = -1; s <= 1; s += 2) {
              if (this.enemies.length < cap) {
                this.spawnEnemy('PRISM', e.x + s * 68, e.y + 18);
              }
            }
          } else if (bKind === 'HYDRA' && phase >= 2 && (e.bossSubStep ?? 0) === 0) {
            e.bossSubStep = 1;
            for (let s = -1; s <= 1; s += 2) {
              if (this.enemies.length < cap) {
                this.spawnEnemy('WRAITH', e.x + s * 78, e.y - 24);
              }
            }
          }
        }
        if (isMain && phase >= 3 && this.effectiveQuality === 'high') {
          e.phaseSparkTimer = (e.phaseSparkTimer ?? 0) - dt;
          if (e.phaseSparkTimer <= 0) {
            e.phaseSparkTimer = 0.12;
            const sa = this.rand() * Math.PI * 2;
            const sr = e.radius * (0.45 + this.rand() * 0.42);
            const spd = 48 + this.rand() * 78;
            this.spawnParticle(
              e.x + Math.cos(sa) * sr,
              e.y + Math.sin(sa) * sr,
              Math.cos(sa) * spd + e.vx * 0.25,
              Math.sin(sa) * spd + e.vy * 0.25,
              2.0 + this.rand() * 1.4,
              0.28 + this.rand() * 0.14,
              this.rand() < 0.45 ? BOSS_PALETTE_COLOR[bKind] : PALETTE.ivory,
              0.91,
              'spark'
            );
          }
        }

        const dist = Math.sqrt(d2) || 1;
        const tangX = -dy / dist;
        const tangY = dx / dist;
        const step = e.patternIndex ?? 0;

        if (bKind === 'SENTINEL') {
          const desiredDist = 260;
          const radial = dist > desiredDist ? 1 : dist < 170 ? -0.55 : 0.1;
          const moveSpd = MINI_BOSS_SPEED * Math.min(1.35, speedMult);
          const spec = getBossPhaseStep('SENTINEL', phase, step);
          if (e.aiState === 'APPROACH') {
            const tvx = ((dx / dist) * radial + tangX * 0.65) * moveSpd;
            const tvy = ((dy / dist) * radial + tangY * 0.65) * moveSpd;
            e.vx += (tvx - e.vx) * Math.min(1, dt * 2.8);
            e.vy += (tvy - e.vy) * Math.min(1, dt * 2.8);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0 && d2 < 660 * 660) {
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = angleToPlayer;
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.vx *= Math.pow(0.03, dt);
            e.vy *= Math.pow(0.03, dt);
            if (e.aiTimer > 0.22) e.targetAngle = angleToPlayer;
            e.angle = e.targetAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              if (spec.pattern === 'fan') {
                this.patternFan(e, 5, 0.44, 265 * Math.min(1.3, speedMult), 5.5, 2.8, PALETTE.coral);
                this.spawnShockwave(e.x, e.y, 64, PALETTE.brass, 2.2, 0.28, false);
              } else {
                this.patternAimed(e, 225 * Math.min(1.32, speedMult), 15, 3.8, PALETTE.coralBright);
                this.spawnShockwave(e.x, e.y, 72, PALETTE.coralBright, 2.4, 0.3, false);
              }
              e.patternIndex = step + 1;
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
            }
          } else if (e.aiState === 'ACTION') {
            e.vx *= Math.pow(0.06, dt);
            e.vy *= Math.pow(0.06, dt);
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'COOLDOWN';
              e.aiTimer = spec.cooldown;
            }
          } else {
            e.vx *= Math.pow(0.08, dt);
            e.vy *= Math.pow(0.08, dt);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = 0.9 + this.erand(e) * 0.35;
            }
          }
        } else if (bKind === 'REAPER') {
          // Fast mini-boss: 3 chained telegraphed line dashes leaving slow projectile trail
          const moveSpd = 128 * Math.min(1.35, speedMult);
          const spec = getBossPhaseStep('REAPER', phase, step);
          if (e.aiState === 'APPROACH') {
            const tvx = ((dx / dist) * 0.8 + tangX * 0.72) * moveSpd;
            const tvy = ((dy / dist) * 0.8 + tangY * 0.72) * moveSpd;
            e.vx += (tvx - e.vx) * Math.min(1, dt * 3.8);
            e.vy += (tvy - e.vy) * Math.min(1, dt * 3.8);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.bossSubStep = 0;
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = angleToPlayer;
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.vx *= Math.pow(0.02, dt);
            e.vy *= Math.pow(0.02, dt);
            if (e.aiTimer > 0.16) e.targetAngle = angleToPlayer;
            e.angle = e.targetAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              this.patternDashLunge(e, REAPER_DASH_SPEED * Math.min(1.25, speedMult), PALETTE.teal);
              e.bossTimer = 0.08;
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
            }
          } else if (e.aiState === 'ACTION') {
            e.bossTimer = (e.bossTimer ?? 0) - dt;
            if (e.bossTimer <= 0 && this.freeBullets.length > 0) {
              e.bossTimer = this.effectiveQuality === 'low' ? 0.19 : 0.11;
              const backA = e.angle + Math.PI;
              const spd = 80 * this.getBossBulletSpeedMult();
              this.spawnBullet(
                e.x + Math.cos(backA) * e.radius * 0.7,
                e.y + Math.sin(backA) * e.radius * 0.7,
                Math.cos(backA) * spd,
                Math.sin(backA) * spd,
                6,
                1,
                false,
                2.8,
                PALETTE.teal,
                0,
                e.type
              );
            }
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              const chainIdx = (e.bossSubStep ?? 0) + 1;
              if (chainIdx < REAPER_DASH_COUNT) {
                e.bossSubStep = chainIdx;
                e.aiState = 'WINDUP';
                e.aiTimer = spec.windup;
                e.targetAngle = angleToPlayer;
                this.audio.playTelegraph();
              } else {
                e.bossSubStep = 0;
                e.patternIndex = step + 1;
                e.aiState = 'COOLDOWN';
                e.aiTimer = spec.cooldown;
              }
            }
          } else {
            e.vx *= Math.pow(0.05, dt);
            e.vy *= Math.pow(0.05, dt);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = 0.85 + this.erand(e) * 0.35;
            }
          }
        } else if (bKind === 'PRISM_MOTHER') {
          // Hovers near center, rotating 4-way cross spiral, summons 2 Prisms at 50% HP
          const spec = getBossPhaseStep('PRISM_MOTHER', phase, step);
          const cx = this.width * 0.5 + Math.cos(e.spin * 0.25) * 48;
          const cy = this.height * 0.5 + Math.sin(e.spin * 0.22) * 32;
          const cdx = cx - e.x;
          const cdy = cy - e.y;
          e.vx += (cdx * 1.4 - e.vx) * Math.min(1, dt * 2.2);
          e.vy += (cdy * 1.4 - e.vy) * Math.min(1, dt * 2.2);
          e.angle = e.spin * 0.65;
          if (e.aiState === 'APPROACH') {
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = e.spin;
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.bossTimer = 0;
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
              this.spawnShockwave(e.x, e.y, 78, PALETTE.cyanBright, 2.2, 0.32, false);
            }
          } else if (e.aiState === 'ACTION') {
            e.bossTimer = (e.bossTimer ?? 0) - dt;
            if (e.bossTimer <= 0) {
              e.bossTimer = this.effectiveQuality === 'low' ? 0.40 : 0.24;
              this.patternSpiral(e, e.spin * 1.45, 4, 210, 5.5, 3.2, PALETTE.cyanBright);
            }
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.patternIndex = step + 1;
              e.aiState = 'COOLDOWN';
              e.aiTimer = spec.cooldown;
            }
          } else {
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = 0.65 + this.erand(e) * 0.3;
            }
          }
        } else if (bKind === 'DREADNOUGHT') {
          const enrageMult = phase === 3 ? 1.32 : phase === 2 ? 1.14 : 1.0;
          const desiredDist = 265;
          const radial = dist > desiredDist ? 1 : dist < 175 ? -0.5 : 0.08;
          const moveSpd = BOSS_SPEED * enrageMult * Math.min(1.35, speedMult);
          const spec = getBossPhaseStep('DREADNOUGHT', phase, step);
          if (e.aiState === 'APPROACH') {
            const tvx = ((dx / dist) * radial + tangX * 0.6) * moveSpd;
            const tvy = ((dy / dist) * radial + tangY * 0.6) * moveSpd;
            e.vx += (tvx - e.vx) * Math.min(1, dt * 2.5);
            e.vy += (tvy - e.vy) * Math.min(1, dt * 2.5);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = angleToPlayer;
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.vx *= Math.pow(0.02, dt);
            e.vy *= Math.pow(0.02, dt);
            if (e.aiTimer > 0.24) e.targetAngle = angleToPlayer;
            e.angle = e.targetAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              if (spec.pattern === 'fan') {
                this.patternFan(
                  e,
                  7,
                  0.58,
                  275 * Math.min(1.32, speedMult) * (phase === 3 ? 1.1 : 1),
                  5.5,
                  3.0,
                  PALETTE.coral
                );
                this.spawnShockwave(e.x, e.y, 82, PALETTE.brass, 2.5, 0.32, false);
              } else if (spec.pattern === 'ring') {
                this.patternRing(
                  e,
                  12,
                  235 * Math.min(1.3, speedMult) * (phase === 3 ? 1.12 : 1),
                  e.targetAngle,
                  6,
                  3.2,
                  PALETTE.coralBright
                );
                this.spawnShockwave(e.x, e.y, 110, PALETTE.coralBright, 2.6, 0.38, true);
              } else if (spec.pattern === 'dash') {
                this.patternDashLunge(e, 520 * Math.min(1.32, speedMult), PALETTE.coralBright);
              } else {
                this.patternAimed(e, 235 * Math.min(1.32, speedMult), 16, 4.0, PALETTE.coralBright);
                this.spawnShockwave(e.x, e.y, 88, PALETTE.coralBright, 2.5, 0.34, false);
              }
              e.patternIndex = step + 1;
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
            }
          } else if (e.aiState === 'ACTION') {
            if (e.vx * e.vx + e.vy * e.vy > 240 * 240 && this.rand() < 0.8) {
              this.spawnParticle(e.x, e.y, -e.vx * 0.14, -e.vy * 0.14, 3.4, 0.24, PALETTE.coralBright, 0.9, 'spark');
            } else {
              e.vx *= Math.pow(0.08, dt);
              e.vy *= Math.pow(0.08, dt);
            }
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'COOLDOWN';
              e.aiTimer = spec.cooldown;
            }
          } else {
            e.vx *= Math.pow(0.04, dt);
            e.vy *= Math.pow(0.04, dt);
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = phase === 3 ? 0.55 : phase === 2 ? 0.72 : 0.9;
            }
          }
        } else if (bKind === 'HYDRA') {
          // 3 rotating orbital heads; active heads = phase (1..3); summons Wraiths once in phase 2
          const spec = getBossPhaseStep('HYDRA', phase, step);
          const desiredDist = 250;
          const radial = dist > desiredDist ? 0.85 : dist < 165 ? -0.55 : 0.12;
          const moveSpd = (BOSS_SPEED + 8) * Math.min(1.3, speedMult);
          e.bossAngle2 = (e.bossAngle2 ?? 0) + dt * (0.75 + phase * 0.28);
          e.angle = angleToPlayer;
          if (e.aiState === 'APPROACH') {
            const tvx = ((dx / dist) * radial + tangX * 0.58) * moveSpd;
            const tvy = ((dy / dist) * radial + tangY * 0.58) * moveSpd;
            e.vx += (tvx - e.vx) * Math.min(1, dt * 2.4);
            e.vy += (tvy - e.vy) * Math.min(1, dt * 2.4);
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = angleToPlayer;
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.vx *= Math.pow(0.05, dt);
            e.vy *= Math.pow(0.05, dt);
            e.targetAngle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              const orbitR = e.radius * 1.18;
              const baseRot = e.bossAngle2 ?? 0;
              const activeHeads = phase;
              for (let h = 0; h < activeHeads; h++) {
                const ha = baseRot + (h * Math.PI * 2) / 3;
                const hx = e.x + Math.cos(ha) * orbitR;
                const hy = e.y + Math.sin(ha) * orbitR;
                const aim = Math.atan2(py - hy, px - hx);
                if (spec.pattern === 'aimed') {
                  this.patternAimed(e, 240, 11, 3.4, PALETTE.violet, hx, hy, aim);
                } else {
                  const count = this.scalePatternCount(3);
                  if (count > 0) {
                    this.firePoolSafeFan(
                      hx,
                      hy,
                      aim,
                      count,
                      0.26,
                      255 * this.getBossBulletSpeedMult(),
                      5.5,
                      3.1,
                      PALETTE.violet,
                      10,
                      e.type
                    );
                  }
                }
              }
              this.spawnShockwave(e.x, e.y, 96, PALETTE.violet, 2.4, 0.34, false);
              e.patternIndex = step + 1;
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
            }
          } else if (e.aiState === 'ACTION') {
            e.vx *= Math.pow(0.08, dt);
            e.vy *= Math.pow(0.08, dt);
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'COOLDOWN';
              e.aiTimer = spec.cooldown;
            }
          } else {
            e.vx *= Math.pow(0.06, dt);
            e.vy *= Math.pow(0.06, dt);
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = 0.72 + this.erand(e) * 0.32;
            }
          }
        } else {
          // ECLIPSE: gentle gravity pull zone, sweeping 0.8s telegraphed laser beams, slow rain in phase 3
          const spec = getBossPhaseStep('ECLIPSE', phase, step);
          const cx = this.width * 0.5 + Math.cos(e.spin * 0.14) * 34;
          const cy = this.height * 0.5 + Math.sin(e.spin * 0.11) * 24;
          e.vx += ((cx - e.x) * 0.8 - e.vx) * Math.min(1, dt * 1.8);
          e.vy += ((cy - e.y) * 0.8 - e.vy) * Math.min(1, dt * 1.8);

          // Gentle escapable gravity pull toward Eclipse when within radius
          if (d2 > 56 * 56 && d2 < ECLIPSE_PULL_RADIUS * ECLIPSE_PULL_RADIUS && !this.playerDying && this.player.dashTimer <= 0) {
            const pRatio = 1 - dist / ECLIPSE_PULL_RADIUS;
            const pullForce = ECLIPSE_PULL_STRENGTH * (0.45 + 0.55 * pRatio);
            this.player.vx -= (dx / dist) * pullForce * dt;
            this.player.vy -= (dy / dist) * pullForce * dt;
          }

          if (e.aiState === 'APPROACH') {
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'WINDUP';
              e.aiTimer = spec.windup;
              e.targetAngle = angleToPlayer - ECLIPSE_LASER_SWEEP_ARC * 0.5;
              e.bossAngle2 = e.targetAngle;
              e.bossSubStep = spec.pattern === 'rain' ? 1 : 0; // 1 = rain, 0 = laser
              this.audio.playTelegraph();
            }
          } else if (e.aiState === 'WINDUP') {
            e.angle = e.targetAngle;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              if ((e.bossSubStep ?? 0) === 1) {
                this.patternRain(e, 9, 145, PALETTE.bronze);
                this.spawnShockwave(e.x, e.y, 120, PALETTE.bronze, 2.5, 0.42, true);
              } else {
                e.bossAngle2 = e.targetAngle;
              }
              e.aiState = 'ACTION';
              e.aiTimer = spec.actionDur;
            }
          } else if (e.aiState === 'ACTION') {
            if ((e.bossSubStep ?? 0) === 0) {
              const progress = 1 - Math.max(0, e.aiTimer) / ECLIPSE_LASER_DURATION;
              const beamAngle = e.targetAngle + progress * ECLIPSE_LASER_SWEEP_ARC;
              e.bossAngle2 = beamAngle;
              e.angle = beamAngle;
              if (this.checkEclipseLaserHit(e, beamAngle)) {
                this.damagePlayer(e.x, e.y, true, e.type);
              }
              if (phase >= 2 && this.checkEclipseLaserHit(e, beamAngle + Math.PI)) {
                this.damagePlayer(e.x, e.y, true, e.type);
              }
            }
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.patternIndex = step + 1;
              e.aiState = 'COOLDOWN';
              e.aiTimer = spec.cooldown;
            }
          } else {
            e.angle = angleToPlayer;
            e.aiTimer -= dt;
            if (e.aiTimer <= 0) {
              e.aiState = 'APPROACH';
              e.aiTimer = phase >= 3 ? 0.65 : 0.95;
            }
          }
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Subtle propulsion exhaust particles behind moving Sentinel ships (disabled in low)
      if (this.effectiveQuality !== 'low') {
        const speedSq = e.vx * e.vx + e.vy * e.vy;
        if (
          speedSq > 45 * 45 &&
          this.rand() <
            ((e.type === 'STRIKER' || e.type === 'LANCER') && e.aiState === 'ACTION' ? 0.55 : 0.16)
        ) {
          const backX = e.x - Math.cos(e.angle) * (e.radius * 0.95);
          const backY = e.y - Math.sin(e.angle) * (e.radius * 0.95);
          const exhaustColor =
            e.type === 'STRIKER' || e.type === 'LANCER' || e.type === 'BOSS'
              ? PALETTE.coralBright
              : e.type === 'WRAITH'
                ? PALETTE.violet
                : e.type === 'PRISM'
                  ? PALETTE.cyanBright
                  : e.type === 'SPLITTER'
                    ? PALETTE.teal
                    : PALETTE.brass;
          const spreadAngle = e.angle + Math.PI + (this.rand() - 0.5) * 0.45;
          const exhaustSpd = 55 + this.rand() * 55;
          this.spawnParticle(
            backX + (this.rand() - 0.5) * 5,
            backY + (this.rand() - 0.5) * 5,
            Math.cos(spreadAngle) * exhaustSpd,
            Math.sin(spreadAngle) * exhaustSpd,
            e.type === 'BASTION' || e.type === 'AEGIS' || e.type === 'MINI_BOSS' || e.type === 'BOSS'
              ? 2.6
              : 1.9,
            0.22 + this.rand() * 0.14,
            exhaustColor,
            0.9,
            'spark'
          );
        }
      }

      for (let j = i - 1; j >= 0; j--) {
        const other = this.enemies[j];
        const sdx = e.x - other.x;
        const sdy = e.y - other.y;
        const minDist = e.radius + other.radius + 4;
        const sd2 = sdx * sdx + sdy * sdy;
        if (sd2 > 0 && sd2 < minDist * minDist) {
          const sdist = Math.sqrt(sd2);
          const overlap = minDist - sdist;
          const nx = sdx / sdist;
          const ny = sdy / sdist;
          const eBoss = e.type === 'MINI_BOSS' || e.type === 'BOSS';
          const oBoss = other.type === 'MINI_BOSS' || other.type === 'BOSS';
          const wE = eBoss && !oBoss ? 0.1 : !eBoss && oBoss ? 0.6 : 0.35;
          const wO = oBoss && !eBoss ? 0.1 : !oBoss && eBoss ? 0.6 : 0.35;
          e.x += nx * overlap * wE;
          e.y += ny * overlap * wE;
          other.x -= nx * overlap * wO;
          other.y -= ny * overlap * wO;
        }
      }

      const pdx = e.x - px;
      const pdy = e.y - py;
      const contactR = e.radius + this.player.radius - 3;
      if (pdx * pdx + pdy * pdy < contactR * contactR) {
        if (this.player.invulnTimer <= 0 && !this.playerDying) {
          const isBoss = e.type === 'MINI_BOSS' || e.type === 'BOSS';
          if (isBoss && e.bossContactCooldown && e.bossContactCooldown > 0) {
            continue;
          }
          if (isBoss) {
            e.bossContactCooldown = BOSS_CONTACT_COOLDOWN;
          }
          this.damagePlayer(e.x, e.y, isBoss, e.type, true);
          if (this.playerDying) break;
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    const p = this.player;
    const zoom = Math.max(0.5, this.arenaZoom);
    const halfW = (this.width * 0.5) / zoom;
    const halfH = (this.height * 0.5) / zoom;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const arenaMargin = 420;
    const minBoundX = Math.min(cx - halfW, p.x) - arenaMargin;
    const maxBoundX = Math.max(cx + halfW, p.x) + arenaMargin;
    const minBoundY = Math.min(cy - halfH, p.y) - arenaMargin;
    const maxBoundY = Math.max(cy + halfH, p.y) + arenaMargin;

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (
        b.life <= 0 ||
        b.x < minBoundX ||
        b.x > maxBoundX ||
        b.y < minBoundY ||
        b.y > maxBoundY
      ) {
        this.releaseBulletAt(i);
        continue;
      }

      const pdx = b.x - p.x;
      const pdy = b.y - p.y;
      if (pdx * pdx + pdy * pdy > 4000 * 4000) {
        this.releaseBulletAt(i);
        continue;
      }

      if (b.fromPlayer) {
        let removeBullet = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (e.id === b.lastHitEnemyId || e.id === b.prevHitEnemyId) continue;
          const edx = b.x - e.x;
          const edy = b.y - e.y;
          const hitR = b.radius + e.radius;
          if (edx * edx + edy * edy < hitR * hitR) {
            const wasHeavy =
              e.type === 'BASTION' ||
              e.type === 'AEGIS' ||
              e.type === 'MINI_BOSS' ||
              e.type === 'BOSS';
            e.hp -= b.damage;
            e.hitFlash = 0.095;
            if (!this.isAutomatedTest()) {
              this.runShotsHit += 1;
            }
            if (this.tutorialStep === 2) {
              this.tutorialHits += 1;
              if (this.tutorialHits >= 3) {
                this.tutorialStep = 3;
                this.emitHud();
              }
            }
            if (e.type !== 'MINI_BOSS' && e.type !== 'BOSS') {
              e.vx += b.vx * 0.08;
              e.vy += b.vy * 0.08;
            }
            this.spawnBurst(b.x, b.y, 4, PALETTE.ivory, 130, 2, true);

            const targetId = e.id;
            if (e.hp <= 0) {
              this.destroyEnemy(j, b.isSideShot === true);
            } else {
              this.audio.playHit(wasHeavy);
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
              b.prevHitEnemyId = b.lastHitEnemyId;
              b.lastHitEnemyId = targetId;
            } else {
              removeBullet = true;
            }
            break;
          }
        }
        if (removeBullet && this.bullets[i] === b) {
          this.releaseBulletAt(i);
        }
      } else {
        const hitR = b.radius + p.radius - 3;
        const distSq = pdx * pdx + pdy * pdy;
        if (hitR > 0 && distSq < hitR * hitR) {
          if (p.invulnTimer <= 0 && !this.playerDying) {
            const bx = b.x;
            const by = b.y;
            const srcType = b.sourceType;
            this.releaseBulletAt(i);
            this.damagePlayer(bx, by, false, srcType, false);
            // damagePlayer mutates this.bullets in-place; exit loop to avoid stale indices
            break;
          }
        } else if (
          !b.grazed &&
          !this.playerDying &&
          p.invulnTimer <= 0 &&
          p.overdriveTimer <= 0
        ) {
          // Universal graze check: Vespa replaces base bonus with its higher stat (does not stack)
          const shipGrazeBonus = SHIP_DEFS[this.getActiveShipId()].stats.grazeOverdriveBonus;
          const grazeBonus = shipGrazeBonus > 0 ? shipGrazeBonus : GRAZE_BASE_BONUS;
          const grazeR = Math.max(0, hitR) + 22;
          if (distSq < grazeR * grazeR) {
            b.grazed = true;
            if (!this.isAutomatedTest()) {
              this.runGrazes += 1;
            }
            p.overdriveCharge = Math.min(100, p.overdriveCharge + grazeBonus);
            if (this.grazeComboCooldown <= 0) {
              this.grazeComboCooldown = GRAZE_COMBO_COOLDOWN;
              const prevCombo = this.combo;
              this.combo = Math.min(8, this.combo + 1);
              if (!this.isAutomatedTest() && prevCombo < 8 && this.combo >= 8) {
                this.runMaxComboHits += 1;
              }
              this.maxCombo = Math.max(this.maxCombo, this.combo);
              this.comboTimer = this.comboDuration;
            }
            // Keep at most 1 active graze floating text by updating it in place
            const grazeText = translate(this.lang, 'floating.graze');
            let existingIdx = -1;
            for (let k = 0; k < this.floatingTexts.length; k++) {
              if (this.floatingTexts[k].text === grazeText) {
                existingIdx = k;
                break;
              }
            }
            if (existingIdx >= 0) {
              const ft = this.floatingTexts[existingIdx];
              ft.x = b.x;
              ft.y = b.y - 10;
              ft.vy = -34;
              ft.life = 0.45;
              ft.maxLife = 0.45;
            } else {
              this.spawnFloatingText(b.x, b.y - 10, -34, grazeText, PALETTE.cyanBright, 0.45);
            }
            if (this.effectiveQuality !== 'low') {
              const g = this.grazeGlows[this.grazeGlowCursor];
              this.grazeGlowCursor = (this.grazeGlowCursor + 1) % GRAZE_GLOW_POOL_SIZE;
              g.active = true;
              g.x = b.x;
              g.y = b.y;
              g.life = 0.22;
              g.maxLife = 0.22;
            }
            if (!this.isAutomatedTest()) {
              this.audio.playUiHover();
            }
            if (p.overdriveCharge >= 100) {
              this.activateOverdrive();
            }
          }
        }
      }
    }
  }

  private flushPendingBossClear(): void {
    this.pendingBossClear = false;
    this.clearChainQueue();
    const ex = this.bossDeathX;
    const ey = this.bossDeathY;
    const isMainBoss = isMainBossKind(this.bossDeathKind);

    // Clear remaining spawn queue & enemy bullets, explode escorts immediately with 0 points
    this.waveSpawnQueue.length = 0;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i].fromPlayer) {
        this.releaseBulletAt(i);
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const esc = this.enemies[i];
      if (!esc) continue;
      const escX = esc.x;
      const escY = esc.y;
      this.releaseEnemyAt(i);
      this.spawnAstrolabeExplosion(escX, escY, PALETTE.brass, PALETTE.coral, 'small');
    }

    // Drop overdrive sparks & optional repair core
    const sparkCount = isMainBoss ? 14 : 8;
    for (let s = 0; s < sparkCount; s++) {
      const a = (s / sparkCount) * Math.PI * 2 + this.grand() * 0.3;
      const spd = 85 + this.grand() * 110;
      this.spawnSpark(ex, ey, Math.cos(a) * spd, Math.sin(a) * spd, 10.0, 20, 'overdrive');
    }
    if (this.player.hp < this.player.maxHp) {
      const a = this.grand() * Math.PI * 2;
      this.spawnSpark(ex, ey, Math.cos(a) * 55, Math.sin(a) * 55, 12.0, 50, 'repair');
    }

    this.spawnAstrolabeExplosion(ex, ey, PALETTE.coralBright, PALETTE.brass, 'large');
    this.audio.playBossExplosion(isMainBoss);
    this.clearActiveBossSprite();
    this.emitHud();
  }

  private destroyEnemy(
    index: number,
    fromSideShot = false,
    chainDepth = 0,
    chainSlot = -1,
    fromChain = false
  ): void {
    const e = this.enemies[index];
    if (!e) return;
    const ex = e.x;
    const ey = e.y;
    const etype = e.type;
    this.releaseEnemyAt(index);
    this.kills += 1;
    if (!this.isAutomatedTest()) {
      this.runKillsByType[ENEMY_TYPE_INDEX[etype]] += 1;
    }

    const sideBonusMult =
      fromSideShot ? 1 + SHIP_DEFS[this.getActiveShipId()].stats.sideShotScoreBonus : 1;

    if (etype === 'MINI_BOSS' || etype === 'BOSS') {
      const deadBossKind: BossKind =
        e.bossKind ?? (etype === 'BOSS' ? 'DREADNOUGHT' : 'SENTINEL');
      const isMainBoss = isMainBossKind(deadBossKind);
      if (!this.isAutomatedTest()) {
        this.defeatedBossKinds.add(deadBossKind);
        if (isMainBoss) {
          this.runBossesDefeated += 1;
          this.upgradeRerolls = Math.min(MAX_UPGRADE_REROLLS, this.upgradeRerolls + 1);
          this.tryUnlockMidRunAchievement('bossHunter');
        } else {
          this.runMiniBossesDefeated += 1;
          this.tryUnlockMidRunAchievement('firstMiniBoss');
        }
        if (this.runBossWaveDamageTaken === 0) {
          this.tryUnlockMidRunAchievement('untouchable');
        }
        if (this.player.hp === 1) {
          this.tryUnlockMidRunAchievement('survivor');
        }
        if (hasCollectorUpgradeSet(this.upgrades)) {
          this.tryUnlockMidRunAchievement('collector');
        }
        this.evaluateAndPersistHangarUnlocks(!isMainBoss && this.runBossWaveDamageTaken === 0);
      }
      const bossPoints = Math.round(
        (isMainBoss
          ? BOSS_SCORE_PER_TIER * Math.max(1, Math.floor(this.wave / 10))
          : MINI_BOSS_SCORE_PER_TIER * Math.max(1, Math.floor(this.wave / 5))) * sideBonusMult
      );
      this.addScore(bossPoints, ex, ey);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.06);
      this.shakeIntensity = Math.max(this.shakeIntensity, isMainBoss ? 22 : 16);
      if (isMainBoss) {
        this.triggerSlowMo(BOSS_SLOWMO_SCALE, BOSS_SLOWMO_HOLD_SEC, BOSS_SLOWMO_RECOVER_SEC);
      } else {
        this.triggerSlowMo(
          MINIBOSS_SLOWMO_SCALE,
          MINIBOSS_SLOWMO_HOLD_SEC,
          MINIBOSS_SLOWMO_RECOVER_SEC
        );
      }

      // Defer enemy bullet & escort cleanup until after collision loops finish
      this.bossDeathTimer = BOSS_DEATH_DELAY;
      this.bossDeathX = ex;
      this.bossDeathY = ey;
      this.bossDeathKind = deadBossKind;
      this.bossDeathSubIndex = 1;
      this.pendingBossClear = true;
      if (!this.isAutomatedTest()) {
        this.audio.stopMusic(1.0);
      }
      this.emitHud();
      return;
    }

    const isHeavy =
      etype === 'BASTION' || etype === 'SPLITTER' || etype === 'AEGIS' || etype === 'PRISM';
    const basePoints =
      etype === 'AEGIS'
        ? 160
        : etype === 'PRISM'
          ? 135
          : etype === 'BASTION'
            ? 120
            : etype === 'LANCER'
              ? 115
              : etype === 'SPLITTER'
                ? 90
                : etype === 'WRAITH'
                  ? 85
                  : etype === 'STRIKER'
                    ? 75
                    : etype === 'MINI_SCOUT'
                      ? 30
                      : 50;

    this.addScore(Math.round(basePoints * sideBonusMult), ex, ey);

    const primaryColor =
      etype === 'STRIKER' || etype === 'LANCER'
        ? PALETTE.coral
        : etype === 'WRAITH'
          ? PALETTE.violet
          : etype === 'PRISM'
            ? PALETTE.cyanBright
            : etype === 'SPLITTER'
              ? PALETTE.teal
              : PALETTE.brass;
    const secondaryColor =
      etype === 'STRIKER' || etype === 'AEGIS'
        ? PALETTE.brass
        : etype === 'LANCER'
          ? PALETTE.violet
          : etype === 'WRAITH'
            ? PALETTE.cyanBright
            : etype === 'SPLITTER' || etype === 'PRISM'
              ? PALETTE.brass
              : PALETTE.coral;

    const scale = isHeavy ? 'large' : etype === 'MINI_SCOUT' ? 'small' : 'medium';
    this.spawnAstrolabeExplosion(ex, ey, primaryColor, secondaryColor, scale);

    this.audio.playEnemyDestroy(scale);
    this.shakeIntensity = Math.max(this.shakeIntensity, isHeavy ? 8.5 : 4.5);
    if (isHeavy) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
    }

    const sparkCount =
      etype === 'BASTION' || etype === 'AEGIS' ? 3 : etype === 'MINI_SCOUT' ? 1 : 2;
    for (let s = 0; s < sparkCount; s++) {
      const a = this.grand() * Math.PI * 2;
      const spd = 70 + this.grand() * 80;
      this.spawnSpark(ex, ey, Math.cos(a) * spd, Math.sin(a) * spd, 8.0, 15, 'overdrive');
    }

    if (this.player.hp < this.player.maxHp) {
      let activeRepairCores = 0;
      for (let i = 0; i < this.sparks.length; i++) {
        if (this.sparks[i].kind === 'repair') activeRepairCores++;
      }
      // Probabilistic repair core drop — never guaranteed even when damaged
      if (activeRepairCores < 1) {
        const criticalBonus = this.player.hp <= 1 ? 0.08 : 0;
        const repairChance =
          etype === 'BASTION' || etype === 'SPLITTER' || etype === 'AEGIS' || etype === 'PRISM'
            ? 0.26 + criticalBonus
            : etype === 'STRIKER' || etype === 'LANCER'
              ? 0.13 + criticalBonus * 0.75
              : etype === 'SCOUT' || etype === 'WRAITH'
                ? 0.06 + criticalBonus * 0.5
                : 0;
        if (this.grand() < repairChance) {
          const a = this.grand() * Math.PI * 2;
          const spd = 42 + this.grand() * 44;
          this.spawnSpark(ex, ey, Math.cos(a) * spd, Math.sin(a) * spd, 11.5, 50, 'repair');
        }
      }
    }

    if (etype === 'SPLITTER') {
      const offset = 18;
      this.spawnEnemy('MINI_SCOUT', ex - offset, ey);
      this.spawnEnemy('MINI_SCOUT', ex + offset, ey);
    } else if (etype === 'PRISM' && !fromChain) {
      const shardSpeed = 175;
      for (let k = 0; k < 4; k++) {
        if (this.freeBullets.length <= 0) break;
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        this.spawnBullet(
          ex + Math.cos(a) * 14,
          ey + Math.sin(a) * 14,
          Math.cos(a) * shardSpeed,
          Math.sin(a) * shardSpeed,
          5,
          1,
          false,
          1.25,
          PALETTE.cyanBright,
          0,
          'PRISM'
        );
      }
    }

    // Queue delayed area explosion for BASTION, SPLITTER, and PRISM (non-recursive)
    if (
      (etype === 'BASTION' || etype === 'SPLITTER' || etype === 'PRISM') &&
      chainDepth < CHAIN_MAX_LINKS
    ) {
      this.enqueueChainExplosion(ex, ey, primaryColor, chainDepth, chainSlot);
    }

    this.emitHud();
  }

  private damagePlayer(
    sourceX: number,
    sourceY: number,
    isBossContact = false,
    sourceType?: EnemyType,
    fromContact = false
  ): void {
    const prof = this.debugProfilingEnabled;
    const profStart = prof ? performance.now() : 0;
    const p = this.player;

    // Bastilha passive 'Casco reforçado': absorbs 1 contact hit per wave (non-stacking)
    if (fromContact && this.bastilhaWaveShieldReady && !this.isAutomatedTest()) {
      this.bastilhaWaveShieldReady = false;
      p.invulnTimer = 0.55;
      const angle = Math.atan2(p.y - sourceY, p.x - sourceX);
      p.vx = Math.cos(angle) * 240;
      p.vy = Math.sin(angle) * 240;
      this.spawnShockwave(p.x, p.y, 120, '#7AE4FF', 2.4, 0.36, false);
      this.spawnBurst(p.x, p.y, 10, '#7AE4FF', 180, 2.2, true);
      this.spawnFloatingText(
        p.x,
        p.y - 24,
        -40,
        translate(this.lang, 'floating.shieldAbsorb'),
        '#7AE4FF',
        1.0
      );
      this.audio.playHullPressurize(true);
      this.emitHud();
      return;
    }

    p.hp -= 1;
    if (!this.isAutomatedTest()) {
      this.runDamageTaken += 1;
      this.runBossWaveDamageTaken += 1;
      this.runLastDamageSource = sourceType ?? (isBossContact ? 'BOSS' : this.runLastDamageSource);
    }
    p.invulnTimer = isBossContact ? 0.75 : 1.25;
    this.combo = 1;
    this.comboTimer = 0;

    const angle = Math.atan2(p.y - sourceY, p.x - sourceX);
    const knockSpd = isBossContact ? 210 : 300;
    p.vx = Math.cos(angle) * knockSpd;
    p.vy = Math.sin(angle) * knockSpd;

    this.shakeIntensity = 12;
    this.shakePhase = 0;
    this.damageFlashTimer = this.damageFlashDuration;
    this.damagePulseId += 1;
    this.audio.playPlayerDamage();
    this.vibrate(45);
    const burstCount =
      this.effectiveQuality === 'low' ? 8 : this.effectiveQuality === 'medium' ? 12 : 20;
    this.spawnBurst(p.x, p.y, burstCount, PALETTE.coralBright, 260, 3.2, true);
    this.spawnShockwave(p.x, p.y, 165, PALETTE.coral, 3.0, 0.4, false);

    // Defensive pulse pushes nearby regular enemies and clears immediate bullets
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.type === 'MINI_BOSS' || e.type === 'BOSS') continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < 190 * 190) {
        const d = Math.sqrt(d2);
        e.vx += (dx / d) * 340;
        e.vy += (dy / d) * 340;
      }
    }
    // Clear nearby enemy bullets in-place without allocating a new array
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const bdx = b.x - p.x;
      const bdy = b.y - p.y;
      if (!b.fromPlayer && bdx * bdx + bdy * bdy <= 190 * 190) {
        this.releaseBulletAt(i);
      }
    }

    if (
      p.hp === 1 &&
      this.getUpgradeLevel('emergencyRepair') > 0 &&
      this.emergencyRepairCooldownWaves <= 0
    ) {
      const repStart = prof ? performance.now() : 0;
      this.emergencyRepairCooldownWaves = 2;
      p.hp = Math.min(p.maxHp, p.hp + this.emergencyRepairHealAmount);
      if (p.hp >= p.maxHp) {
        this.hullHealProgress = 0;
      }
      this.repairAnimTimer = this.repairAnimDuration;
      this.repairPulseId += 1;
      this.repairMoteAccum = 0;
      this.audio.playHullPressurize(p.hp >= p.maxHp);
      this.spawnFloatingText(
        p.x,
        p.y - 30,
        -44,
        translate(this.lang, 'floating.emergencyRepair'),
        '#7AE4FF',
        1.35
      );
      this.spawnShockwave(p.x, p.y, 185, '#7AE4FF', 2.8, 0.55, true);
      if (prof) {
        const repMs = performance.now() - repStart;
        this.profEventMask |= 4;
        this.profRepairMs += repMs;
        if (import.meta.env.DEV) {
          console.log(`[Perf] repairActivation (emergency): ${repMs.toFixed(3)}ms (hp=${p.hp}/${p.maxHp})`);
        }
      }
    }

    if (this.isAutomatedTest() && p.hp <= 0) {
      // Benchmark pilot is invulnerable (never dies) after full damagePlayer cost/FX/audio run
      p.hp = 1;
    }

    if (p.hp <= 0) {
      p.hp = 0;
      this.playerDying = true;
      this.resetTimeScale();
      if (!this.isAutomatedTest()) {
        this.clearSavedGame();
      } else {
        cancelScheduledSave();
      }
      this.playerDetonated = false;
      this.playerDeathTimer = 0;
      this.playerVentAccum = 0;
      this.playerSubBlastIndex = 0;
      this.playerDeathSpinVel = (this.rand() < 0.5 ? -1 : 1) * 2.4;
      this.clearAllInputs();
      while (this.bullets.length > 0) {
        this.freeBullets.push(this.bullets.pop()!);
      }
      this.audio.playDecompression();
    }

    this.emitHud();
    this.profFrameMarkers |= MARKER_DAMAGE;
    if (prof) {
      const dmgMs = performance.now() - profStart;
      this.profEventMask |= 1;
      this.profDamageMs += dmgMs;
      if (import.meta.env.DEV) {
        console.log(`[Perf] damagePlayer: ${dmgMs.toFixed(3)}ms (hp=${p.hp}/${p.maxHp})`);
      }
    }
  }

  private updateSparks(dt: number): void {
    const prof = this.debugProfilingEnabled;
    const spStart = prof ? performance.now() : 0;
    const p = this.player;
    const magnetMult =
      (1 + 0.6 * this.getUpgradeLevel('sparkMagnet')) *
      (this.getUpgradeLevel('eclipseSingularity') > 0 ? 2 : 1);
    const chargeMult = 1 + 0.2 * this.getUpgradeLevel('overdriveCharge');
    const drag = Math.pow(0.08, dt);
    const collectRadiusSq = (p.radius + 14) * (p.radius + 14);

    let overdriveCollected = 0;
    let repairCollected = 0;
    let overdriveScoreSum = 0;
    let repairBonusSum = 0;
    let healProgressGain = 0;
    let shouldActivateOverdrive = false;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.releaseSparkAt(i);
        continue;
      }

      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const d2 = dx * dx + dy * dy;

      const pullRadius = (s.kind === 'repair' ? 205 : 185) * magnetMult;
      if (d2 < pullRadius * pullRadius && d2 > 0.0001) {
        const dist = Math.sqrt(d2);
        const pull = (1 - dist / pullRadius) * 1450;
        s.vx += (dx / dist) * pull * dt;
        s.vy += (dy / dist) * pull * dt;
      }

      s.vx *= drag;
      s.vy *= drag;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (d2 < collectRadiusSq) {
        const val = s.value;
        const kind = s.kind;
        this.releaseSparkAt(i);
        const prevCombo = this.combo;
        this.combo = Math.min(8, this.combo + 1);
        if (!this.isAutomatedTest() && prevCombo < 8 && this.combo >= 8) {
          this.runMaxComboHits += 1;
        }
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.comboTimer = this.comboDuration;

        if (kind === 'repair') {
          repairCollected += 1;
          repairBonusSum += val;
        } else {
          overdriveCollected += 1;
          overdriveScoreSum += Math.round(val * this.combo);
          if (p.overdriveTimer <= 0 && !shouldActivateOverdrive) {
            p.overdriveCharge = Math.min(100, p.overdriveCharge + 7.5 * chargeMult);
            if (p.overdriveCharge >= 100) {
              shouldActivateOverdrive = true;
            }
          } else if (p.hp < p.maxHp) {
            healProgressGain += 0.2;
          }
        }
      }
    }

    if (overdriveCollected === 0 && repairCollected === 0) {
      return;
    }

    if (!this.isAutomatedTest()) {
      this.runSparksCollected += overdriveCollected + repairCollected;
      if (this.combo >= 8) {
        this.tryUnlockMidRunAchievement('maxCombo');
      }
    }

    if (overdriveScoreSum > 0) {
      this.applyScoreGain(Math.round(overdriveScoreSum * this.scoreMultiplier), p.x, p.y);
    }

    if (overdriveCollected > 0) {
      this.audio.playSparkPickup(this.combo, overdriveCollected);
    }

    let triggeredRepair = false;
    if (shouldActivateOverdrive) {
      this.activateOverdrive();
    } else if (healProgressGain > 0 && p.hp < p.maxHp) {
      this.hullHealProgress += healProgressGain;
      if (this.hullHealProgress >= 1) {
        this.hullHealProgress -= 1;
        if (this.hullHealProgress >= 1) {
          this.hullHealProgress %= 1;
        }
        if (p.hp + 1 >= p.maxHp) {
          this.hullHealProgress = 0;
        }
        this.triggerHullRepair(repairBonusSum);
        triggeredRepair = true;
      } else if (repairCollected === 0) {
        this.spawnBurst(p.x, p.y, Math.min(8, 2 + overdriveCollected), '#7AE4FF', 110, 1.8);
      }
    } else if (overdriveCollected > 0 && repairCollected === 0) {
      this.spawnBurst(p.x, p.y, Math.min(8, 2 + overdriveCollected), PALETTE.brass, 110, 1.6);
    }

    if (repairCollected > 0 && !triggeredRepair) {
      this.triggerHullRepair(repairBonusSum);
    }

    this.emitHud();
    this.profFrameMarkers |= MARKER_SPARK_PICKUP;
    if (prof) {
      const spMs = performance.now() - spStart;
      this.profEventMask |= 2;
      this.profSparkMs += spMs;
      if (import.meta.env.DEV) {
        console.log(
          `[Perf] sparkPickup batch (overdrive=${overdriveCollected}, repair=${repairCollected}): ${spMs.toFixed(3)}ms (combo=${this.combo})`
        );
      }
    }
  }

  private triggerHullRepair(bonusValue: number): void {
    const prof = this.debugProfilingEnabled;
    const repStart = prof ? performance.now() : 0;
    const p = this.player;
    const healed = p.hp < p.maxHp;
    if (healed) {
      p.hp = Math.min(p.maxHp, p.hp + 1);
      if (p.hp >= p.maxHp) {
        this.hullHealProgress = 0;
      }
      this.repairAnimTimer = this.repairAnimDuration;
      if (bonusValue > 0) {
        this.addScore(bonusValue);
      }
      this.spawnFloatingText(
        p.x,
        p.y - 24,
        -42,
        this.lang === 'en' ? '+1 HULL' : '+1 CASCO',
        '#7AE4FF',
        1.15
      );
      this.spawnShockwave(p.x, p.y, 148, '#5CE1FF', 2.4, 0.56, true);
      this.spawnBurst(p.x, p.y, 16, '#7AE4FF', 210, 2.5, true);
    } else {
      this.hullHealProgress = 0;
      this.repairAnimTimer = 0.65;
      this.addScore(150);
      this.spawnFloatingText(
        p.x,
        p.y - 24,
        -42,
        this.lang === 'en' ? '+150 SHIELD' : '+150 ESCUDO',
        '#7AE4FF',
        0.95
      );
      this.spawnShockwave(p.x, p.y, 112, '#5CE1FF', 2.0, 0.42, false);
    }
    this.repairPulseId += 1;
    this.repairMoteAccum = 0;
    this.audio.playHullPressurize(p.hp >= p.maxHp);
    this.vibrate(REPAIR_VIBRATE_PATTERN);
    this.emitHud();
    this.profFrameMarkers |= MARKER_REPAIR;
    if (prof) {
      const repMs = performance.now() - repStart;
      this.profEventMask |= 4;
      this.profRepairMs += repMs;
      if (import.meta.env.DEV) {
        console.log(`[Perf] repairActivation (${healed ? 'heal' : 'shield'}): ${repMs.toFixed(3)}ms (hp=${p.hp}/${p.maxHp})`);
      }
    }
  }

  private activateOverdrive(): void {
    const p = this.player;
    const odPlusLvl = this.getUpgradeLevel('overdrivePlus');
    p.overdriveTimer = p.overdriveDuration;
    p.overdriveCharge = 100;
    if (odPlusLvl > 0) {
      p.invulnTimer = Math.max(p.invulnTimer, 1.4 + 0.5 * odPlusLvl);
      this.spawnShockwave(p.x, p.y, 150, '#7AE4FF', 2.4, 0.42, false);
    }
    this.audio.playOverdrive();
    this.vibrate([16, 20, 24]);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);

    // Clean Solaris-palette shockwaves and radial sparks
    this.spawnShockwave(p.x, p.y, 175, PALETTE.coralBright, 2.8, 0.44, true);
    this.spawnShockwave(p.x, p.y, 125, PALETTE.brass, 2.0, 0.36, false);
    this.spawnBurst(p.x, p.y, 16, PALETTE.coralBright, 240, 2.8);
    this.spawnBurst(p.x, p.y, 8, PALETTE.ivory, 180, 2.2);

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i].fromPlayer) {
        this.releaseBulletAt(i);
      }
    }
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.type === 'MINI_BOSS' || e.type === 'BOSS') continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < 340 * 340) {
        const d = Math.sqrt(d2);
        e.vx += (dx / d) * 380;
        e.vy += (dy / d) * 380;
      }
    }
    this.emitHud();
  }

  private updateParticlesAndWaves(dt: number): void {
    let activeCount = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      activeCount += 1;
      const d = Math.pow(pt.drag, dt * 60);
      pt.vx *= d;
      pt.vy *= d;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.angle += pt.vAngle * dt;
      if (pt.growth !== 0) {
        pt.size += pt.growth * dt;
      }
    }
    this.activeParticleCount = activeCount;

    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      const eased = 1 - Math.pow(1 - progress, 3);
      s.radius = 8 + (s.maxRadius - 8) * eased;
      if (s.astrolabe) {
        s.rotation += dt * 1.1;
      }
    }

    for (let i = 0; i < GRAZE_GLOW_POOL_SIZE; i++) {
      const g = this.grazeGlows[i];
      if (!g.active) continue;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) {
        this.releaseFloatingTextAt(i);
      }
    }
  }

  private emitHud(): void {
    if (this.inUpdateStep) {
      this.hudDirty = true;
      return;
    }
    this.flushHud();
  }

  private flushHud(): void {
    const prof = this.debugProfilingEnabled;
    const now = performance.now();
    const h0 = prof ? now : 0;
    const p = this.player;

    let bossEnemy: Enemy | null = null;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.type === 'MINI_BOSS' || e.type === 'BOSS') {
        bossEnemy = e;
        break;
      }
    }

    const state = this.state;
    const score = this.score;
    const highScore = this.highScore;
    const combo = this.combo;
    const comboTimerRatio = combo > 1 ? quantizeHudRatio(this.comboTimer / this.comboDuration) : 0;
    const wave = this.wave;
    const hp = p.hp;
    const maxHp = p.maxHp;
    const overdriveRatio = quantizeHudRatio(p.overdriveCharge / 100);
    const overdriveActive = p.overdriveTimer > 0;
    const dashReadyRatio = quantizeHudRatio(1 - p.dashCooldown / p.dashMaxCooldown);
    const kills = this.kills;
    const maxCombo = this.maxCombo;
    const waveBanner = this.waveBanner;
    const newRecord = this.newRecord;
    const damageFlashRatio = quantizeHudRatio(this.damageFlashTimer / this.damageFlashDuration);
    const damagePulseId = this.damagePulseId;
    const repairAnimRatio = quantizeHudRatio(this.repairAnimTimer / this.repairAnimDuration);
    const repairPulseId = this.repairPulseId;
    const hullHealProgress = hp < maxHp ? quantizeHudRatio(this.hullHealProgress) : 0;
    const isBoss = bossEnemy !== null;
    const bossKind: BossKind | null = bossEnemy
      ? (bossEnemy.bossKind ?? (bossEnemy.type === 'BOSS' ? 'DREADNOUGHT' : 'SENTINEL'))
      : null;
    const bossHpRatio = bossEnemy ? quantizeHudRatio(bossEnemy.hp / Math.max(1, bossEnemy.maxHp)) : 0;
    const bossPhase = bossEnemy ? (bossEnemy.phase ?? 1) : 1;
    const upgradeTier = state === 'UPGRADE' ? this.upgradeTier : null;
    const upgradeChoices = state === 'UPGRADE' ? this.upgradeChoices : EMPTY_UPGRADE_CHOICES;
    const upgradeRerolls = this.upgradeRerolls;
    const upgradeRerollSeq = this.upgradeRerollSeq;
    const upgradesVersion = this.upgradesVersion;
    const upgradesRef = upgradesVersion > 0 ? this.upgrades : EMPTY_UPGRADES;
    const countdown = state === 'COUNTDOWN' ? Math.max(0, Math.ceil(this.countdownTimer)) : 0;
    const shipId = this.getActiveShipId();
    const bastilhaShieldActive = this.bastilhaWaveShieldReady;
    const tutorialStep = this.tutorialStep;
    const tutorialProgress =
      tutorialStep === 1
        ? quantizeHudRatio(Math.min(1, this.tutorialMoveDist / 160))
        : tutorialStep === 2
          ? quantizeHudRatio(Math.min(1, this.tutorialHits / 3))
          : 0;

    const prev = this.lastSentHud;
    const criticalChanged =
      !prev ||
      prev.state !== state ||
      prev.highScore !== highScore ||
      prev.wave !== wave ||
      prev.hp !== hp ||
      prev.maxHp !== maxHp ||
      prev.overdriveActive !== overdriveActive ||
      prev.waveBanner !== waveBanner ||
      prev.newRecord !== newRecord ||
      prev.damagePulseId !== damagePulseId ||
      prev.repairPulseId !== repairPulseId ||
      prev.isBoss !== isBoss ||
      prev.bossKind !== bossKind ||
      prev.bossPhase !== bossPhase ||
      prev.upgradeTier !== upgradeTier ||
      prev.upgradeChoices !== upgradeChoices ||
      prev.upgradeRerolls !== upgradeRerolls ||
      prev.upgradeRerollSeq !== upgradeRerollSeq ||
      prev.upgradesVersion !== upgradesVersion ||
      prev.countdown !== countdown ||
      prev.shipId !== shipId ||
      prev.bastilhaShieldActive !== bastilhaShieldActive ||
      prev.tutorialStep !== tutorialStep ||
      prev.tutorialProgress !== tutorialProgress;

    const rapidChanged =
      !prev ||
      prev.score !== score ||
      prev.kills !== kills ||
      prev.maxCombo !== maxCombo ||
      prev.combo !== combo ||
      prev.comboTimerRatio !== comboTimerRatio ||
      prev.overdriveRatio !== overdriveRatio ||
      prev.dashReadyRatio !== dashReadyRatio ||
      prev.bossHpRatio !== bossHpRatio ||
      prev.damageFlashRatio !== damageFlashRatio ||
      prev.repairAnimRatio !== repairAnimRatio ||
      prev.hullHealProgress !== hullHealProgress;

    if (!criticalChanged && !rapidChanged) {
      if (prof) {
        const hudMs = performance.now() - h0;
        this.profEmitHudCalls += 1;
        this.profEmitHudMs += hudMs;
        if (import.meta.env.DEV) {
          console.log(`[Perf] emitHud (skip): ${hudMs.toFixed(3)}ms`);
        }
      }
      return;
    }

    // Cap rapid-only updates (combo, overdriveRatio, bossHpRatio, timers) to reduce React commit stalls
    const devMem =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
        : undefined;
    const minRapidIntervalMs =
      this.benchmarkActive || (typeof devMem === 'number' && devMem > 0 && devMem <= 2) ? 250 : 150;
    if (!criticalChanged && now - this.lastHudEmitMs < minRapidIntervalMs) {
      this.hudDirty = true;
      return;
    }

    const next: HudSnapshot = {
      state,
      score,
      highScore,
      combo,
      comboTimerRatio,
      wave,
      hp,
      maxHp,
      overdriveRatio,
      overdriveActive,
      dashReadyRatio,
      kills,
      maxCombo,
      waveBanner,
      newRecord,
      damageFlashRatio,
      damagePulseId,
      repairAnimRatio,
      repairPulseId,
      hullHealProgress,
      isBoss,
      bossKind,
      bossHpRatio,
      bossPhase,
      upgradeTier,
      upgradeChoices,
      upgradeRerolls,
      upgradeRerollSeq,
      upgrades: upgradesRef,
      upgradesVersion,
      countdown,
      shipId,
      bastilhaShieldActive,
      tutorialStep,
      tutorialProgress,
    };

    this.lastSentHud = next;
    this.lastHudEmitMs = now;
    this.hudDirty = false;
    this.profFrameMarkers |= MARKER_EMIT_HUD;
    this.onHudUpdate(next);
    if (prof) {
      const hudMs = performance.now() - h0;
      this.profEmitHudCalls += 1;
      this.profEmitHudSent += 1;
      this.profEmitHudMs += hudMs;
      if (import.meta.env.DEV) {
        console.log(`[Perf] emitHud (SENT): ${hudMs.toFixed(3)}ms`);
      }
    }
  }

  private syncCanvasSize(): void {
    const parent = this.canvas.parentElement;
    const targetW = Math.max(1, Math.floor(parent ? parent.clientWidth : window.innerWidth));
    const targetH = Math.max(1, Math.floor(parent ? parent.clientHeight : window.innerHeight));
    const metrics = this.computeBackingMetrics(targetW, targetH);
    if (
      targetW !== this.width ||
      targetH !== this.height ||
      metrics.scale !== this.dpr ||
      this.canvas.width !== metrics.bw ||
      this.canvas.height !== metrics.bh
    ) {
      this.resize();
    }
  }

  private ensureDamageVignetteCache(w: number, h: number): HTMLCanvasElement {
    const vw = Math.max(2, Math.ceil(w * 0.5));
    const vh = Math.max(2, Math.ceil(h * 0.5));
    if (!this.damageVignetteCanvas || this.damageVignetteW !== vw || this.damageVignetteH !== vh) {
      const canvas = this.damageVignetteCanvas ?? document.createElement('canvas');
      canvas.width = vw;
      canvas.height = vh;
      const vctx = canvas.getContext('2d');
      if (vctx) {
        vctx.clearRect(0, 0, vw, vh);
        const rOuter = Math.hypot(vw * 0.5, vh * 0.5);
        const rInner = Math.min(vw, vh) * 0.34;
        const grad = vctx.createRadialGradient(vw * 0.5, vh * 0.5, rInner, vw * 0.5, vh * 0.5, rOuter);
        grad.addColorStop(0, 'rgba(220, 48, 38, 0)');
        grad.addColorStop(0.68, 'rgba(220, 48, 38, 0.24)');
        grad.addColorStop(1, 'rgba(232, 65, 52, 0.58)');
        vctx.fillStyle = grad;
        vctx.fillRect(0, 0, vw, vh);
      }
      this.damageVignetteCanvas = canvas;
      this.damageVignetteW = vw;
      this.damageVignetteH = vh;
    }
    return this.damageVignetteCanvas;
  }

  private applyScreenShakeTransform(): void {
    const shakeTarget = this.canvas.parentElement ?? this.canvas;
    if (
      this.shakeIntensity > 0 &&
      this.screenShakeScale > 0 &&
      this.state !== 'PAUSED' &&
      this.state !== 'UPGRADE'
    ) {
      const t = this.shakePhase;
      const shakeAmt =
        this.effectiveQuality === 'low'
          ? Math.min(this.shakeIntensity, 6) * 0.45 * this.screenShakeScale
          : this.shakeIntensity * this.screenShakeScale;
      const rawSx = (Math.sin(t * 46) * 0.72 + Math.cos(t * 73) * 0.28) * shakeAmt;
      const rawSy = (Math.cos(t * 41) * 0.72 + Math.sin(t * 67) * 0.28) * shakeAmt;
      const sx = Math.round(rawSx * 2) * 0.5;
      const sy = Math.round(rawSy * 2) * 0.5;
      if (!this.shakeTransformActive || sx !== this.lastShakeSx || sy !== this.lastShakeSy) {
        shakeTarget.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
        this.lastShakeSx = sx;
        this.lastShakeSy = sy;
        this.shakeTransformActive = true;
      }
    } else if (this.shakeTransformActive) {
      shakeTarget.style.transform = '';
      this.shakeTransformActive = false;
      this.lastShakeSx = Number.NaN;
      this.lastShakeSy = Number.NaN;
    }
  }

  private render(): void {
    const diagScene: DiagnosticSceneId | null = this.diagnosticActive
      ? BENCHMARK_DIAGNOSTIC_SCENES[this.diagnosticSceneIndex]
      : null;

    // Scene 1 (Clean canvas): single fillRect only, zero background/cache/entity work
    if (diagScene === 'diag_clear_no_hud') {
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.bgDeep;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    this.syncCanvasSize();
    this.applyScreenShakeTransform();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Draw opaque cached radial backdrop directly across the full physical backing buffer
    const bgCanvas = this.ensureBgCache(w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bgCanvas, 0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.save();

    if (this.state === 'TITLE_MENU') {
      this.renderTitleWarpJump(ctx, w, h);
      ctx.restore();
      return;
    }

    if (this.state === 'INTRO_CUTSCENE') {
      if (this.cutsceneController && this.cutsceneStarted) {
        this.cutsceneController.render(ctx, w, h);
      } else {
        this.renderTitleWarpJump(ctx, w, h);
      }
      ctx.restore();
      return;
    }

    ctx.save();
    const effectiveZoom = Math.max(0.5, this.arenaZoom);
    const invZoom = 1 / effectiveZoom;
    const halfViewW = w * 0.5 * invZoom;
    const halfViewH = h * 0.5 * invZoom;
    this.viewMinX = w * 0.5 - halfViewW;
    this.viewMaxX = w * 0.5 + halfViewW;
    this.viewMinY = h * 0.5 - halfViewH;
    this.viewMaxY = h * 0.5 + halfViewH;
    this.renderWs = effectiveZoom * this.dpr;
    this.renderWtX = w * 0.5 * (1 - effectiveZoom) * this.dpr;
    this.renderWtY = h * 0.5 * (1 - effectiveZoom) * this.dpr;
    ctx.setTransform(this.renderWs, 0, 0, this.renderWs, this.renderWtX, this.renderWtY);

    this.renderBackdrop(ctx, w, h);

    const isoScene = this.isolationActive
      ? BENCHMARK_ISOLATION_SCENES[this.isolationSceneIndex]
      : diagScene === 'diag_bg_no_hud' ||
          diagScene === 'diag_bg_hud' ||
          diagScene === 'diag_bg_no_desync'
        ? 'bg'
        : null;

    if (isoScene !== 'bg') {
      this.renderDashTrails(ctx);
      if (isoScene !== 'bg_player') {
        this.renderSparks(ctx);
        this.renderEnemies(ctx);
      }
      this.renderBullets(ctx);
      const playerVisible = this.player.hp > 0 || (this.playerDying && !this.playerDetonated);
      if (this.biomeJumpT >= 0) {
        this.renderBiomeJumpPortalsBack(ctx, w, h);
      }
      if (playerVisible) {
        this.renderPlayer(ctx);
      }
      if (this.biomeJumpT >= 0) {
        this.renderBiomeJumpPortalsFront(ctx, w, h);
      }
      this.renderParticlesAndWaves(ctx);
      if (this.effectiveQuality !== 'low') {
        const prevAlpha = ctx.globalAlpha;
        const glowSprite = this.getGlowSprite(PALETTE.cyanBright, 16);
        for (let i = 0; i < GRAZE_GLOW_POOL_SIZE; i++) {
          const g = this.grazeGlows[i];
          if (!g.active) continue;
          const t = g.life / g.maxLife;
          const r = 10 + (1 - t) * 12;
          ctx.globalAlpha = t * 0.72;
          ctx.drawImage(glowSprite, g.x - r, g.y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = prevAlpha;
      }
      if (this.effectiveQuality === 'high') {
        this.renderCombatAdditivePass(ctx, playerVisible);
      }
      if (isoScene !== 'bg_player') {
        this.renderFloatingTexts(ctx);
      }
    }

    ctx.restore();

    if (this.state === 'PLAYING' && !this.playerDying) {
      if (this.showOffscreenIndicators) {
        this.renderOffscreenIndicators(ctx, w, h);
      }
      this.renderOffscreenPlayerIndicator(ctx, w, h);
      if (this.mouseMovedRecently && !this.touchMode) {
        this.renderReticle(ctx);
      }
      if (
        this.moveTouch ||
        this.aimTouch ||
        (this.mobileControls.fixedSticks && (this.touchMode || this.isTouchDevice))
      ) {
        this.renderTouchSticks(ctx);
      }
    } else if (this.playerDying && !this.playerDetonated) {
      this.renderOffscreenPlayerIndicator(ctx, w, h);
    }

    ctx.restore();

    // 60fps GPU-fast cached red damage impact vignette (avoids DOM/React repaints & per-frame gradient allocs)
    if (this.damageFlashTimer > 0 && !this.isDiagnosticDisableDamageFx()) {
      const ratio = Math.max(0, Math.min(1, this.damageFlashTimer / this.damageFlashDuration));
      const vigCanvas = this.ensureDamageVignetteCache(w, h);
      ctx.globalAlpha = ratio;
      ctx.drawImage(vigCanvas, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    if (this.biomeJumpT >= 0) {
      this.renderBiomeJump(ctx, w, h);
    }
  }

  /** Desenha a metade traseira (halo/vórtice) dos portais magenta e dourado em coordenadas de mundo. */
  private renderBiomeJumpPortalsBack(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.biomeJumpT;
    if (t < BIOME_JUMP_PEAK_SEC) {
      const open = Math.min(1, t / 0.28);
      this.drawBiomePortal(
        ctx,
        this.biomeJumpEntryX,
        this.biomeJumpEntryY,
        this.biomeJumpEntryAngle,
        open,
        t,
        0,
        'back',
        true
      );
      return;
    }
    const closeEnd = BIOME_JUMP_PORTAL_CLOSE_START_SEC + BIOME_JUMP_PORTAL_CLOSE_SEC;
    if (t < closeEnd) {
      const p0x = w * 0.16;
      const p0y = h * 0.79;
      const exitAngle = Math.atan2(h * 0.745 - p0y, w * 0.27 - p0x);
      const dissolve =
        t <= BIOME_JUMP_PORTAL_CLOSE_START_SEC
          ? 0
          : Math.min(1, (t - BIOME_JUMP_PORTAL_CLOSE_START_SEC) / BIOME_JUMP_PORTAL_CLOSE_SEC);
      this.drawBiomePortal(ctx, p0x, p0y, exitAngle, 1, t, dissolve, 'back', false);
    }
  }

  /** Desenha o anel frontal dos portais magenta e dourado para profundidade (nave entra/sai de dentro). */
  private renderBiomeJumpPortalsFront(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.biomeJumpT;
    if (t < BIOME_JUMP_PEAK_SEC) {
      const open = Math.min(1, t / 0.28);
      this.drawBiomePortal(
        ctx,
        this.biomeJumpEntryX,
        this.biomeJumpEntryY,
        this.biomeJumpEntryAngle,
        open,
        t,
        0,
        'front',
        true
      );
      return;
    }
    const closeEnd = BIOME_JUMP_PORTAL_CLOSE_START_SEC + BIOME_JUMP_PORTAL_CLOSE_SEC;
    if (t < closeEnd && t < BIOME_JUMP_ARRIVE_SEC + 0.12) {
      const p0x = w * 0.16;
      const p0y = h * 0.79;
      const exitAngle = Math.atan2(h * 0.745 - p0y, w * 0.27 - p0x);
      const dissolve =
        t <= BIOME_JUMP_PORTAL_CLOSE_START_SEC
          ? 0
          : Math.min(1, (t - BIOME_JUMP_PORTAL_CLOSE_START_SEC) / BIOME_JUMP_PORTAL_CLOSE_SEC);
      this.drawBiomePortal(ctx, p0x, p0y, exitAngle, 1, t, dissolve, 'front', false);
    }
  }

  /** Portal espacial magenta e dourado com anéis giratórios e desfazimento suave. */
  private drawBiomePortal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    openProgress: number,
    time: number,
    dissolveProgress: number,
    layer: 'back' | 'front',
    isEntry: boolean
  ): void {
    const smoothOpen = openProgress * openProgress * (3 - 2 * openProgress);
    const fade = Math.max(0, 1 - dissolveProgress);
    const alpha = smoothOpen * fade * fade;
    if (alpha <= 0.01) return;

    const expand = 1 + dissolveProgress * 0.42;
    const radius = 58 * smoothOpen * expand;

    ctx.save();
    ctx.setTransform(this.renderWs, 0, 0, this.renderWs, this.renderWtX, this.renderWtY);
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Perspectiva elíptica perpendicular à direção de viagem da nave
    ctx.scale(0.46, 1);

    if (layer === 'back') {
      // Halo externo magenta difuso
      const halo = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 1.48);
      halo.addColorStop(0, `rgba(232, 121, 249, ${(0.72 * alpha).toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(192, 38, 211, ${(0.42 * alpha).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(192, 38, 211, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Núcleo profundo do portal (vórtice magenta -> centro dourado)
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.94);
      core.addColorStop(0, `rgba(255, 242, 200, ${(0.88 * alpha).toFixed(3)})`);
      core.addColorStop(0.32, `rgba(232, 121, 249, ${(0.78 * alpha).toFixed(3)})`);
      core.addColorStop(0.75, `rgba(76, 29, 149, ${(0.92 * alpha).toFixed(3)})`);
      core.addColorStop(1, `rgba(232, 184, 75, ${(0.95 * alpha).toFixed(3)})`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
      ctx.fill();

      // Anel interno magenta girando anti-horário
      ctx.save();
      ctx.rotate(-time * 3.8);
      ctx.strokeStyle = `rgba(240, 171, 252, ${(0.9 * alpha).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.setLineDash([radius * 0.48, radius * 0.24]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Anel externo dourado sólido
      ctx.strokeStyle = `rgba(232, 184, 75, ${(0.96 * alpha).toFixed(3)})`;
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.98, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Borda frontal fixa do lado da nave (efeito 3D real ao entrar/sair) com traços dourados animados
      const lipStart = isEntry ? Math.PI * 0.52 : -Math.PI * 0.48;
      const lipEnd = isEntry ? Math.PI * 1.48 : Math.PI * 0.48;

      ctx.strokeStyle = `rgba(246, 220, 147, ${(0.95 * alpha).toFixed(3)})`;
      ctx.lineWidth = 4.6;
      ctx.setLineDash([radius * 0.52, radius * 0.3]);
      ctx.lineDashOffset = -time * 52;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.02, lipStart, lipEnd);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = `rgba(217, 70, 239, ${(0.9 * alpha).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.9, lipStart + 0.08, lipEnd - 0.08);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Impacto de troca de bioma: apenas o clarão puro no pico (sem faixas, fundo escuro, tremor ou ondas de choque). */
  private renderBiomeJump(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.biomeJumpT;
    const peak = BIOME_JUMP_PEAK_SEC;
    let flash = 0;
    if (t >= peak - 0.18 && t < peak) flash = (t - (peak - 0.18)) / 0.18;
    else if (t >= peak && t < peak + 0.58) flash = 1 - (t - peak) / 0.58;
    flash = Math.max(0, Math.min(1, flash));

    if (flash <= 0.01) return;
    ctx.save();
    ctx.fillStyle = `rgba(255, 246, 232, ${(0.95 * flash).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const rawDx = this.player.x - w * 0.5;
    const rawDy = this.player.y - h * 0.5;
    const minDim = Math.min(w, h);
    const maxDim = Math.max(w, h);

    // Bounded deep-space parallax preserves strict non-overlap between celestial bodies at any flight distance
    const deepOffsetX = Math.tanh(rawDx / Math.max(600, w * 1.4)) * 72;
    const deepOffsetY = Math.tanh(rawDy / Math.max(450, h * 1.4)) * 56;
    const astrolabeOffsetX = Math.tanh(rawDx / Math.max(500, w)) * 22;
    const astrolabeOffsetY = Math.tanh(rawDy / Math.max(400, h)) * 18;
    const starScrollX = rawDx * 0.14;
    const starScrollY = rawDy * 0.14;

    // Expanded view coverage so zoomed-out Wave 10+ and starfields fill the full canvas edge-to-edge
    const zoom = Math.max(0.55, this.arenaZoom);
    const spanW = w / zoom;
    const spanH = h / zoom;
    const originX = w * 0.5 - spanW * 0.5;
    const originY = h * 0.5 - spanH * 0.5;

    // 1. Randomized Cosmic Nebula (cached at half resolution, rendered in source-over with zero GPU readback)
    if (this.effectiveQuality !== 'low') {
      if (!this.nebulaCache || this.nebulaCache.maxDim !== maxDim) {
        this.rebuildNebulaCache(w, h);
      }
      if (this.nebulaCache) {
        const neb = this.combatNebula;
        const nebX = neb.normX * w - deepOffsetX * 0.85;
        const nebY = neb.normY * h - deepOffsetY * 0.85;

        ctx.save();
        ctx.translate(nebX, nebY);
        ctx.rotate(neb.rotation);
        ctx.globalAlpha = 0.88 + 0.08 * (0.5 + 0.5 * Math.sin(this.sceneryAnimTime * 0.45));
        ctx.drawImage(
          this.nebulaCache.canvas,
          this.nebulaCache.offsetX,
          this.nebulaCache.offsetY,
          this.nebulaCache.width,
          this.nebulaCache.height
        );
        ctx.restore();
      }
    }

    // 2. Dispersed Non-Overlapping Cosmic Scenery (Cached offscreen sprites + viewport culling)
    for (let i = 0; i < this.sceneryBodies.length; i++) {
      const body = this.sceneryBodies[i];
      const bx = body.normX * w - deepOffsetX;
      const by = body.normY * h - deepOffsetY;
      const br = Math.max(10, minDim * body.scale);

      const cullMargin =
        body.kind === 'black_hole'
          ? br * 3.1
          : body.kind === 'star_body'
            ? br * 2.55
            : body.kind === 'planet'
              ? body.hasRings
                ? br * 2.18
                : br * 1.55
              : br + 4;
      if (
        bx + cullMargin < originX ||
        bx - cullMargin > originX + spanW ||
        by + cullMargin < originY ||
        by - cullMargin > originY + spanH
      ) {
        continue;
      }

      const cachedBody = this.ensureSceneryBodyCache(i, body, br);

      if (body.kind === 'star_body') {
        if (cachedBody.kind !== 'simple') continue;
        const pulse = 0.92 + 0.08 * Math.sin(this.sceneryAnimTime * 1.6 + body.pulseOffset);
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(pulse, pulse);
        ctx.drawImage(
          cachedBody.canvas,
          -cachedBody.halfSize,
          -cachedBody.halfSize,
          cachedBody.halfSize * 2,
          cachedBody.halfSize * 2
        );
        ctx.restore();
        continue;
      }

      if (body.kind === 'black_hole') {
        if (cachedBody.kind !== 'black_hole') continue;
        const t = this.sceneryAnimTime;
        const spin = t * 0.48 * body.spinDir;
        const horizonR = br * 0.84;
        const diskRy = br * 0.46;
        const isLowBh = this.effectiveQuality === 'low';
        const isHighBh = this.effectiveQuality === 'high';

        ctx.save();
        ctx.translate(bx, by);

        // 1-3. Cached static gravitational halo, lensing arcs, and back accretion band
        ctx.drawImage(
          cachedBody.backCanvas,
          -cachedBody.halfSize,
          -cachedBody.halfSize,
          cachedBody.halfSize * 2,
          cachedBody.halfSize * 2
        );

        ctx.save();
        ctx.rotate(body.diskTilt);

        // Animated swirling inner accretion streaks (high quality only; medium uses cached disks + hotspots)
        if (isHighBh) {
          ctx.lineCap = 'round';
          const flowPhase = spin * 0.9;
          for (let sIdx = 0; sIdx < 2; sIdx++) {
            const rx = horizonR * (1.32 + sIdx * 1.05);
            const ry = diskRy * (0.44 + sIdx * 0.42);
            const a0 = Math.PI * 1.08 + Math.sin(flowPhase + sIdx * 1.7) * 0.16;
            ctx.strokeStyle =
              sIdx === 0
                ? getAlphaRgba(body.hotRgb, 0.56)
                : getAlphaRgba(body.accretionRgb, 0.34);
            ctx.lineWidth = Math.max(1.0, br * (0.058 - sIdx * 0.022));
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, a0, a0 + Math.PI * 0.78);
            ctx.stroke();
          }

          // Back orbiting rocky asteroids (high quality only, capped)
          const debLimit = Math.min(body.debris.length, 6);
          for (let d = 0; d < debLimit; d++) {
            const deb = body.debris[d];
            const orbA = deb.angleOffset + t * deb.speed * body.spinDir;
            if (Math.sin(orbA) >= 0) continue;
            const ax = Math.cos(orbA) * br * deb.orbitMul;
            const ay = Math.sin(orbA) * diskRy * (deb.orbitMul / 2.2);
            this.drawBlackHoleAsteroidChunk(
              ctx,
              ax,
              ay,
              Math.max(1.6, br * deb.sizeMul),
              deb.rotOffset + t * deb.rotSpeed,
              deb.pts,
              body.hotRgb
            );
          }
        }
        ctx.restore(); // restore unrotated before front sphere

        // 4-5. Cached static event horizon sphere, photon ring, and front accretion disk
        ctx.drawImage(
          cachedBody.frontCanvas,
          -cachedBody.halfSize,
          -cachedBody.halfSize,
          cachedBody.halfSize * 2,
          cachedBody.halfSize * 2
        );

        ctx.save();
        ctx.rotate(body.diskTilt);

        // Animated foreground plasma flow lines (high quality only; medium uses cached disks + hotspots)
        if (isHighBh) {
          ctx.lineCap = 'round';
          const frontFlow = -spin * 0.95;
          for (let fIdx = 0; fIdx < 2; fIdx++) {
            const rx = horizonR * (1.28 + fIdx * 0.62);
            const ry = diskRy * (0.48 + fIdx * 0.3);
            const a0 = 0.14 + Math.cos(frontFlow + fIdx * 1.9) * 0.15;
            ctx.strokeStyle =
              fIdx === 0 ? getAlphaRgba(body.hotRgb, 0.68) : getAlphaRgba(body.accretionRgb, 0.42);
            ctx.lineWidth = Math.max(1.0, br * (0.048 - fIdx * 0.014));
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, a0, a0 + Math.PI * 0.72);
            ctx.stroke();
          }
        }

        // Front orbiting rocky asteroids (high quality only, capped)
        if (isHighBh) {
          const debLimit = Math.min(body.debris.length, 6);
          for (let d = 0; d < debLimit; d++) {
            const deb = body.debris[d];
            const orbA = deb.angleOffset + t * deb.speed * body.spinDir;
            if (Math.sin(orbA) < 0) continue;
            const ax = Math.cos(orbA) * br * deb.orbitMul;
            const ay = Math.sin(orbA) * diskRy * (deb.orbitMul / 2.2);
            this.drawBlackHoleAsteroidChunk(
              ctx,
              ax,
              ay,
              Math.max(1.8, br * deb.sizeMul),
              deb.rotOffset + t * deb.rotSpeed,
              deb.pts,
              body.hotRgb
            );
          }
        }

        // 6. Relativistic Doppler Hotspot (cached glow sprites, source-over / lighter on high)
        const flareX = body.flareSide * horizonR * 1.06;
        const flareY = -horizonR * 0.26;
        const flarePulse = 0.88 + 0.12 * Math.sin(t * 2.2);
        const hotspotR = br * 0.92 * flarePulse;

        const useLighterBh = isHighBh && !this.isLowMemDevice;
        if (useLighterBh) {
          ctx.globalCompositeOperation = 'lighter';
        }
        const outerHotspot = this.getGlowSprite(body.accretionRgb, hotspotR);
        ctx.globalAlpha = isLowBh ? 0.52 : 0.6;
        ctx.drawImage(
          outerHotspot,
          flareX - hotspotR,
          flareY - hotspotR,
          hotspotR * 2,
          hotspotR * 2
        );
        if (!isLowBh) {
          const innerHotspot = this.getGlowSprite(body.hotRgb, hotspotR * 0.45);
          ctx.globalAlpha = 0.86;
          ctx.drawImage(
            innerHotspot,
            flareX - hotspotR * 0.45,
            flareY - hotspotR * 0.45,
            hotspotR * 0.9,
            hotspotR * 0.9
          );
          if (cachedBody.streakCanvas) {
            ctx.globalAlpha = 0.95;
            const sw = cachedBody.streakHalfW * flarePulse;
            const sh = cachedBody.streakHalfH;
            ctx.drawImage(cachedBody.streakCanvas, flareX - sw, flareY - sh, sw * 2, sh * 2);
          }
        }
        if (useLighterBh) {
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = 1;

        ctx.restore(); // end diskTilt
        ctx.restore(); // end black_hole translate
        continue;
      }

      // Moon & Planet (100% static cached offscreen canvas)
      if (cachedBody.kind === 'simple') {
        ctx.drawImage(
          cachedBody.canvas,
          bx - cachedBody.halfSize,
          by - cachedBody.halfSize,
          cachedBody.halfSize * 2,
          cachedBody.halfSize * 2
        );
      }
    }

    // 3. Endless Deep-Space Starfield (100% / 70% / 40% by quality; cached star dot sprite in high, fillRect in low/medium)
    const starFactor =
      this.effectiveQuality === 'low' ? 0.4 : this.effectiveQuality === 'medium' ? 0.7 : 1;
    const starLimit = Math.max(1, Math.round(this.stars.length * starFactor));
    const invSqrtZoom = 1 / Math.sqrt(zoom);
    const starTime = this.sceneryAnimTime * 1.8;
    if (this.effectiveQuality === 'high') {
      const starDot = this.ensureStarDotSprite();
      ctx.fillStyle = PALETTE.ivory;
      for (let i = 0; i < starLimit; i++) {
        const star = this.stars[i];
        const sx = originX + (((star.x * spanW - starScrollX * star.depth) % spanW + spanW) % spanW);
        const sy = originY + (((star.y * spanH - starScrollY * star.depth) % spanH + spanH) % spanH);
        const twinkle = 0.72 + 0.28 * Math.sin(starTime + star.twinklePhase);
        ctx.globalAlpha = star.alpha * twinkle;
        if (star.size >= 1.95) {
          const r = star.size * invSqrtZoom * 1.35;
          ctx.drawImage(starDot, sx - r, sy - r, r * 2, r * 2);
        } else {
          const r = star.size * invSqrtZoom;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
        }
      }
    } else {
      ctx.fillStyle = PALETTE.ivory;
      for (let i = 0; i < starLimit; i++) {
        const star = this.stars[i];
        const sx = originX + (((star.x * spanW - starScrollX * star.depth) % spanW + spanW) % spanW);
        const sy = originY + (((star.y * spanH - starScrollY * star.depth) % spanH + spanH) % spanH);
        const twinkle = 0.72 + 0.28 * Math.sin(starTime + star.twinklePhase);
        ctx.globalAlpha = star.alpha * twinkle;
        const r = star.size * invSqrtZoom;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;

    // 4. Prominent Spinning Great Astrolabe Meridian Rings beneath the Battlefield
    const cx = w * 0.5 - astrolabeOffsetX;
    const cy = h * 0.5 - astrolabeOffsetY;
    const zoneScale = 1 / zoom;

    ctx.save();
    ctx.translate(cx, cy);

    // Wide outer astrolabe meridian ring & equatorial axis for landscape viewports
    if (w > h * 1.15) {
      ctx.strokeStyle = 'rgba(232, 184, 75, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, maxDim * 0.36 * zoneScale, 0, Math.PI * 2);
      ctx.stroke();

      const axisSpan = w * 0.46 * zoneScale;
      const innerGap = minDim * 0.43 * zoneScale;
      if (axisSpan > innerGap + 24) {
        ctx.strokeStyle = 'rgba(232, 184, 75, 0.19)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-axisSpan, 0);
        ctx.lineTo(-innerGap, 0);
        ctx.moveTo(innerGap, 0);
        ctx.lineTo(axisSpan, 0);
        ctx.stroke();

        const tick1 = innerGap + (axisSpan - innerGap) * 0.45;
        const tick2 = axisSpan;
        ctx.beginPath();
        ctx.moveTo(-tick1, -7);
        ctx.lineTo(-tick1, 7);
        ctx.moveTo(tick1, -7);
        ctx.lineTo(tick1, 7);
        ctx.moveTo(-tick2, -7);
        ctx.lineTo(-tick2, 7);
        ctx.moveTo(tick2, -7);
        ctx.lineTo(tick2, 7);
        ctx.stroke();
      }
    }

    const astro = this.ensureAstrolabeCache(minDim);

    // Expanded Level 10+ outer perimeter ring (cached offscreen sprite)
    if (zoom < 0.98) {
      const expandAlpha = Math.min(1, (1 - zoom) / 0.22);
      const eh = astro.expandHalf * zoneScale;
      ctx.save();
      ctx.rotate(-this.sceneryAnimTime * 0.03);
      ctx.globalAlpha = expandAlpha;
      ctx.drawImage(astro.expandCanvas, -eh, -eh, eh * 2, eh * 2);
      ctx.restore();
    }

    // Outer / middle / inner astrolabe meridian rings
    const oh = astro.outerHalf * zoneScale;
    if (this.effectiveQuality === 'low' && astro.combinedLowCanvas) {
      // Single axis-aligned blit on low quality (avoids 3 rotated full-height alpha passes/frame)
      ctx.drawImage(astro.combinedLowCanvas, -oh, -oh, oh * 2, oh * 2);
    } else {
      // Outer calibrated meridian ring (cached offscreen sprite)
      ctx.save();
      ctx.rotate(this.sceneryAnimTime * 0.032);
      ctx.drawImage(astro.outerCanvas, -oh, -oh, oh * 2, oh * 2);
      ctx.restore();

      // Middle counter-rotating dashed meridian ring + orbiting brass pips (cached offscreen sprite)
      const mh = astro.midHalf * zoneScale;
      ctx.save();
      ctx.rotate(-this.sceneryAnimTime * 0.065);
      ctx.drawImage(astro.midCanvas, -mh, -mh, mh * 2, mh * 2);
      ctx.restore();

      // Inner compass dial ring (cached offscreen sprite)
      const ih = astro.innerHalf * zoneScale;
      ctx.save();
      ctx.rotate(this.sceneryAnimTime * 0.1);
      ctx.drawImage(astro.innerCanvas, -ih, -ih, ih * 2, ih * 2);
      ctx.restore();
    }

    ctx.restore();
  }

  private ensureAstrolabeCache(minDim: number) {
    const texScale = Math.max(1, Math.min(2, this.dpr * this.getRenderScale()));
    const roundedMinDim = Math.round(minDim);
    const existing = this.astrolabeCache;
    if (
      existing &&
      existing.minDim === roundedMinDim &&
      Math.abs(existing.texScale - texScale) < 0.05 &&
      existing.quality === this.effectiveQuality
    ) {
      return existing;
    }

    const makeLayer = (halfLogical: number, draw: (cctx: CanvasRenderingContext2D) => void) => {
      const sizePx = Math.max(4, Math.ceil(halfLogical * 2 * texScale));
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const cctx = canvas.getContext('2d');
      if (cctx) {
        cctx.scale(texScale, texScale);
        cctx.translate(halfLogical, halfLogical);
        draw(cctx);
      }
      return canvas;
    };

    const outerR = roundedMinDim * 0.42;
    const outerHalf = Math.ceil(outerR + 12);
    const outerCanvas = makeLayer(outerHalf, (cctx) => {
      cctx.strokeStyle = 'rgba(232, 184, 75, 0.26)';
      cctx.lineWidth = 2.1;
      cctx.beginPath();
      cctx.arc(0, 0, outerR, 0, Math.PI * 2);
      cctx.stroke();

      cctx.strokeStyle = 'rgba(244, 239, 230, 0.12)';
      cctx.lineWidth = 1.1;
      cctx.beginPath();
      cctx.arc(0, 0, outerR - 7, 0, Math.PI * 2);
      cctx.stroke();

      cctx.strokeStyle = 'rgba(232, 184, 75, 0.34)';
      cctx.lineWidth = 1.6;
      cctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const tickIn = i % 3 === 0 ? outerR - 12 : outerR - 6;
        const tickOut = i % 3 === 0 ? outerR + 8 : outerR + 4;
        cctx.moveTo(Math.cos(a) * tickIn, Math.sin(a) * tickIn);
        cctx.lineTo(Math.cos(a) * tickOut, Math.sin(a) * tickOut);
      }
      cctx.stroke();
    });

    const midR = roundedMinDim * 0.285;
    const midHalf = Math.ceil(midR + 12);
    const midCanvas = makeLayer(midHalf, (cctx) => {
      cctx.strokeStyle = 'rgba(232, 184, 75, 0.28)';
      cctx.lineWidth = 1.9;
      cctx.setLineDash([10, 12]);
      cctx.beginPath();
      cctx.arc(0, 0, midR, 0, Math.PI * 2);
      cctx.stroke();
      cctx.setLineDash([]);

      cctx.strokeStyle = 'rgba(232, 184, 75, 0.32)';
      cctx.lineWidth = 1.6;
      cctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        cctx.moveTo(Math.cos(a) * (midR - 9), Math.sin(a) * (midR - 9));
        cctx.lineTo(Math.cos(a) * (midR + 9), Math.sin(a) * (midR + 9));
      }
      cctx.stroke();

      cctx.fillStyle = 'rgba(232, 184, 75, 0.48)';
      for (let i = 0; i < 4; i += 2) {
        const a = (i * Math.PI) / 2;
        cctx.beginPath();
        cctx.arc(Math.cos(a) * midR, Math.sin(a) * midR, 3.2, 0, Math.PI * 2);
        cctx.fill();
      }
    });

    const innerR = roundedMinDim * 0.135;
    const innerHalf = Math.ceil(innerR + 6);
    const innerCanvas = makeLayer(innerHalf, (cctx) => {
      cctx.strokeStyle = 'rgba(232, 184, 75, 0.22)';
      cctx.lineWidth = 1.6;
      cctx.beginPath();
      cctx.arc(0, 0, innerR, 0, Math.PI * 2);
      cctx.stroke();

      cctx.strokeStyle = 'rgba(244, 239, 230, 0.14)';
      cctx.setLineDash([4, 9]);
      cctx.beginPath();
      cctx.arc(0, 0, innerR * 0.72, 0, Math.PI * 2);
      cctx.stroke();
      cctx.setLineDash([]);
    });

    const expandR = roundedMinDim * 0.56;
    const expandHalf = Math.ceil(expandR + 6);
    const expandCanvas = makeLayer(expandHalf, (cctx) => {
      cctx.strokeStyle = 'rgba(232, 184, 75, 0.25)';
      cctx.lineWidth = 2.0;
      cctx.setLineDash([16, 12]);
      cctx.beginPath();
      cctx.arc(0, 0, expandR, 0, Math.PI * 2);
      cctx.stroke();
      cctx.setLineDash([]);
    });

    let combinedLowCanvas: HTMLCanvasElement | null = null;
    if (this.effectiveQuality === 'low') {
      combinedLowCanvas = makeLayer(outerHalf, (cctx) => {
        cctx.drawImage(outerCanvas, -outerHalf, -outerHalf, outerHalf * 2, outerHalf * 2);
        cctx.drawImage(midCanvas, -midHalf, -midHalf, midHalf * 2, midHalf * 2);
        cctx.drawImage(innerCanvas, -innerHalf, -innerHalf, innerHalf * 2, innerHalf * 2);
      });
    }

    const created = {
      minDim: roundedMinDim,
      texScale,
      quality: this.effectiveQuality,
      outerCanvas,
      outerHalf,
      midCanvas,
      midHalf,
      innerCanvas,
      innerHalf,
      expandCanvas,
      expandHalf,
      combinedLowCanvas,
    };
    this.astrolabeCache = created;
    return created;
  }

  private drawBlackHoleAsteroidChunk(
    ctx: CanvasRenderingContext2D,
    ax: number,
    ay: number,
    rad: number,
    rot: number,
    pts: Array<{ a: number; r: number }>,
    hotRgb: string
  ): void {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let pIdx = 0; pIdx < pts.length; pIdx++) {
      const px = Math.cos(pts[pIdx].a) * rad * pts[pIdx].r;
      const py = Math.sin(pts[pIdx].a) * rad * pts[pIdx].r;
      if (pIdx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#1E293B';
    ctx.fill();

    const toCoreA = Math.atan2(-ay, -ax) - rot;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = Math.max(0.7, rad * 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.62, toCoreA - 0.9, toCoreA + 0.9);
    ctx.stroke();

    ctx.strokeStyle = getAlphaRgba(hotRgb, 0.36);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  private renderTitleWarpJump(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.ambientTime;
    const minDim = Math.min(w, h);
    const maxRadius = Math.hypot(w, h) * 1.15;

    // Ship dimensions & clean top-right framing (fits entire nose + upper wing cleanly across aspect ~1.46)
    const frontPair = this.sprites.PLAYER_FRONT;
    const imgAspect = frontPair ? frontPair.normal.width / frontPair.normal.height : 819 / 559;
    const isNarrow = w < h * 1.15;
    const shipH = isNarrow
      ? Math.min(h * 0.46, (w * 0.84) / imgAspect)
      : Math.min(h * 0.66, (w * 0.55) / imgAspect);
    const shipW = shipH * imgAspect;
    const bobX = Math.sin(t * 1.5) * 3.5 + Math.cos(t * 3.7) * 1.0;
    const bobY = Math.cos(t * 2.0) * 3.5 + Math.sin(t * 4.9) * 0.9;
    const pitchMicro = Math.sin(t * 1.2) * 0.012 + Math.cos(t * 3.1) * 0.003;
    const breathScale = 1 + Math.sin(t * 2.6) * 0.007;

    const rightBleed = Math.max(24, shipW * 0.08);
    const topPad = Math.max(18, h * 0.045);
    const shipCenterX = w - shipW * 0.5 + rightBleed + bobX;
    const shipCenterY = topPad + shipH * 0.5 + bobY;

    // Exact measured ship fuselage centerline vector from artwork (nose lower-left -> tail upper-right = -26.4 deg)
    // Coupled live to pitchMicro so warp lines stay 100% locked to the ship's current heading vector
    const baseFuselageAngle = -0.46;
    const axisAngle = baseFuselageAngle + pitchMicro;
    const axisCos = Math.cos(axisAngle); // backward along fuselage (toward upper-right)
    const axisSin = Math.sin(axisAngle);

    // Exact nose tip in screen space (measured from artwork at [-0.494 * shipW, +0.368 * shipH])
    const cosP = Math.cos(pitchMicro);
    const sinP = Math.sin(pitchMicro);
    const localNoseX = -0.494 * shipW * breathScale;
    const localNoseY = 0.368 * shipH * breathScale;
    const noseTipX = shipCenterX + localNoseX * cosP - localNoseY * sinP;
    const noseTipY = shipCenterY + localNoseX * sinP + localNoseY * cosP;

    // Distant forward vanishing point strictly along the ship's forward nose ray (lower-left, off-frame)
    // Placing the vanishing point further ahead keeps all tunnel rays tightly parallel/perspective-aligned with the ship's flight vector
    const vpDist = Math.hypot(w, h) * 0.92;
    const vpX = noseTipX - axisCos * vpDist;
    const vpY = noseTipY - axisSin * vpDist;
    const fullTunnelLen = vpDist + maxRadius * 1.15;

    // Smoothly shifting cosmic hue cycle (No Man's Sky palette: violet/magenta -> crimson/rose -> solar gold -> cyan)
    const hueCycle = t * 0.34;
    const magentaPhase = 0.5 + 0.5 * Math.sin(hueCycle);
    const crimsonPhase = 0.5 + 0.5 * Math.sin(hueCycle + 2.1);
    const goldPhase = 0.5 + 0.5 * Math.sin(hueCycle + 4.2);

    // 1. Deep cosmic warp base wash (zero per-frame gradients: cached glow sprites over deep indigo)
    const glowOriginX = noseTipX - axisCos * (minDim * 0.35);
    const glowOriginY = noseTipY - axisSin * (minDim * 0.35);
    ctx.fillStyle = '#090D1A';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (this.effectiveQuality !== 'low') {
      ctx.globalCompositeOperation = 'lighter';
    }
    const washOuterR = maxRadius * 0.85;
    const magWash = this.getGlowSprite('#8A2691', washOuterR);
    ctx.globalAlpha = 0.55 + 0.25 * magentaPhase;
    ctx.drawImage(magWash, glowOriginX - washOuterR, glowOriginY - washOuterR, washOuterR * 2, washOuterR * 2);

    const crimR = maxRadius * 0.56;
    const crimWash = this.getGlowSprite('#C83C5C', crimR);
    ctx.globalAlpha = 0.35 + 0.25 * crimsonPhase;
    ctx.drawImage(crimWash, glowOriginX - crimR, glowOriginY - crimR, crimR * 2, crimR * 2);

    const goldR = maxRadius * 0.34;
    const goldWash = this.getGlowSprite('#E8B84B', goldR);
    ctx.globalAlpha = 0.42 + 0.28 * goldPhase;
    ctx.drawImage(goldWash, glowOriginX - goldR, glowOriginY - goldR, goldR * 2, goldR * 2);
    ctx.restore();

    // 2. Volumetric Translucent Nebula Light Curtains using pre-baked beam sprites (zero per-frame gradients)
    ctx.save();
    if (this.effectiveQuality !== 'low') {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.translate(vpX, vpY);

    const beamSprites = this.ensureCutsceneBeamSprites();
    const beamCount =
      this.effectiveQuality === 'low' ? 10 : this.effectiveQuality === 'medium' ? 18 : 26;
    const coneHalfSpan = 0.32; // tight perspective fan aligned directly with fuselage axis
    const titlePaletteShift = Math.floor(t * 0.25);
    for (let i = 0; i < beamCount; i++) {
      const normalized = (i / (beamCount - 1)) * 2 - 1; // -1 .. +1
      const sway = Math.sin(t * (0.55 + (i % 5) * 0.1) + i * 1.7) * 0.018;
      const angle = axisAngle + normalized * coneHalfSpan + sway;
      const halfSpread = 0.018 + (i % 4) * 0.009 + 0.006 * Math.sin(t * 1.4 + i);
      const beamLen = fullTunnelLen * (0.88 + 0.16 * Math.sin(t * 0.9 + i * 2.3));
      const beamHalfH = beamLen * Math.tan(halfSpread);

      const paletteIdx = (i + titlePaletteShift) % 5;
      const pulse = 0.58 + 0.42 * Math.sin(t * 1.9 + i * 1.35);
      const peakAlpha = (0.12 + (i % 3) * 0.045) * pulse;

      ctx.save();
      ctx.rotate(angle);
      ctx.globalAlpha = Math.min(1, peakAlpha * 3.1);
      ctx.drawImage(beamSprites[paletteIdx], 0, -beamHalfH, beamLen, beamHalfH * 2);
      ctx.restore();
    }

    // 3. Soft Expanding Volumetric Nebula Clouds using pre-baked ring sprites (zero per-frame gradients)
    const ringSprites = this.ensureCutsceneRingSprites();
    const cloudWaves =
      this.effectiveQuality === 'low' ? 2 : this.effectiveQuality === 'medium' ? 4 : 6;
    for (let i = 0; i < cloudWaves; i++) {
      const progress = (t * 0.46 + i / cloudWaves) % 1;
      const rOuter = vpDist * 0.45 + Math.pow(progress, 1.25) * fullTunnelLen * 0.95;
      const fadeIn = Math.min(1, progress * 3.5);
      const fadeOut = Math.min(1, (1 - progress) * 2.2);
      const alpha = fadeIn * fadeOut * 0.22;
      if (alpha <= 0.006) continue;

      ctx.globalAlpha = Math.min(1, alpha / 0.24);
      ctx.drawImage(ringSprites[i % 3], -rOuter, -rOuter, rOuter * 2, rOuter * 2);
    }
    ctx.restore();

    // 4. Radiant Warp-Core Glow spilling into the lower-left ahead of the ship's nose (cached glow sprites)
    if (this.effectiveQuality !== 'low') {
      ctx.save();
      const corePulse = 1 + 0.08 * Math.sin(t * 6.5);
      const coreR = minDim * 0.52 * corePulse;
      if (this.effectiveQuality === 'high') {
        ctx.globalCompositeOperation = 'lighter';
        const pinkCore = this.getGlowSprite('#F6B2FF', minDim * 0.48);
        ctx.globalAlpha = 0.62;
        ctx.drawImage(pinkCore, glowOriginX - coreR, glowOriginY - coreR, coreR * 2, coreR * 2);
        const whiteCore = this.getGlowSprite('#FFFFFF', minDim * 0.48 * 0.55);
        ctx.globalAlpha = 0.88;
        ctx.drawImage(whiteCore, glowOriginX - coreR * 0.55, glowOriginY - coreR * 0.55, coreR * 1.1, coreR * 1.1);
      } else {
        ctx.fillStyle = 'rgba(255, 236, 210, 0.28)';
        ctx.beginPath();
        ctx.arc(glowOriginX, glowOriginY, coreR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. All speed streaks rushing past strictly behind the Solaris ship
    const streakRatio =
      this.effectiveQuality === 'low' ? 0.4 : this.effectiveQuality === 'medium' ? 0.7 : 1;
    const streakLimit = Math.max(1, Math.round(this.warpStreaks.length * streakRatio));
    this.renderTitleWarpStreaks(ctx, vpX, vpY, vpDist, fullTunnelLen, axisAngle, streakLimit, false);
    ctx.save();
    ctx.globalAlpha = 0.55;
    this.renderTitleWarpStreaks(ctx, vpX, vpY, vpDist, fullTunnelLen, axisAngle, streakLimit, true);
    ctx.restore();

    // 6. Solaris Ship — Dramatic 3/4 Front-Side Close-Up + Live Warp Reflections on the Cockpit Canopy Glass
    ctx.save();
    ctx.translate(shipCenterX, shipCenterY);
    ctx.rotate(pitchMicro);
    ctx.scale(breathScale, breathScale);

    // Subtle cosmic warp light reflection across the nose & cockpit side (cached glow sprites)
    const rimR = shipW * 0.72;
    const rimPink = this.getGlowSprite('#F8C8EB', rimR);
    ctx.globalAlpha = 0.28 + 0.08 * goldPhase;
    ctx.drawImage(rimPink, -shipW * 0.34 - rimR, shipH * 0.24 - rimR, rimR * 2, rimR * 2);
    const rimGold = this.getGlowSprite('#E8B84B', shipW * 0.55);
    ctx.globalAlpha = 0.16;
    ctx.drawImage(rimGold, -shipW * 0.08 - shipW * 0.55, shipH * 0.06 - shipW * 0.55, shipW * 1.1, shipW * 1.1);
    ctx.globalAlpha = 1;

    if (frontPair) {
      ctx.drawImage(frontPair.normal, -shipW / 2, -shipH / 2, shipW, shipH);

      // 6b. Live Hyperspace Warp Reflections clipped strictly to the curved cockpit canopy glass
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.002 * shipW, -0.098 * shipH);
      ctx.bezierCurveTo(
        0.065 * shipW, -0.235 * shipH,
        0.22 * shipW, -0.278 * shipH,
        0.335 * shipW, -0.165 * shipH
      );
      ctx.bezierCurveTo(
        0.36 * shipW, -0.105 * shipH,
        0.348 * shipW, -0.015 * shipH,
        0.275 * shipW, 0.042 * shipH
      );
      ctx.bezierCurveTo(
        0.175 * shipW, 0.078 * shipH,
        0.045 * shipW, 0.02 * shipH,
        -0.002 * shipW, -0.098 * shipH
      );
      ctx.closePath();
      ctx.clip();

      ctx.globalCompositeOperation = 'screen';

      // Shifting cosmic nebula sheen reflected across the curved dome (cached glow sprites)
      const reflR = shipW * 0.25;
      const reflGlow = this.getGlowSprite('#FFDCEE', reflR);
      ctx.globalAlpha = 0.45 + 0.1 * goldPhase;
      ctx.drawImage(reflGlow, 0.15 * shipW - reflR, -0.17 * shipH - reflR, reflR * 2, reflR * 2);
      const reflMagR = shipW * 0.22;
      const reflMag = this.getGlowSprite('#E888FF', reflMagR);
      ctx.globalAlpha = 0.24 + 0.1 * crimsonPhase;
      ctx.drawImage(reflMag, 0.175 * shipW - reflMagR, -0.105 * shipH - reflMagR, reflMagR * 2, reflMagR * 2);
      ctx.globalAlpha = 1;

      // Animated warp light streaks gliding backward across the curved glass
      if (this.effectiveQuality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.lineCap = 'round';
      const localCos = Math.cos(baseFuselageAngle);
      const localSin = Math.sin(baseFuselageAngle);
      const localPerpX = -localSin;
      const localPerpY = localCos;
      const canopyCenterX = 0.175 * shipW;
      const canopyCenterY = -0.105 * shipH;

      for (let r = 0; r < 12; r++) {
        const speed = 1.45 + (r % 4) * 0.52;
        const p = (t * speed + r * 0.23) % 1;
        const along = (p - 0.5) * shipW * 0.38;
        const across = ((r / 11) - 0.5) * shipH * 0.24;
        const len = shipW * (0.075 + (r % 3) * 0.038);

        const sx = canopyCenterX + localCos * along + localPerpX * across;
        const sy = canopyCenterY + localSin * along + localPerpY * across;
        const ex = sx + localCos * len;
        const ey = sy + localSin * len;

        const midX = (sx + ex) * 0.5 + localPerpX * (across * 0.24);
        const midY = (sy + ey) * 0.5 + localPerpY * (across * 0.24);

        const fade = Math.sin(p * Math.PI);
        const streakAlpha = fade * (r % 3 === 0 ? 0.54 : 0.36);
        const streakColor =
          r % 4 === 0
            ? '#FFFFFF'
            : r % 4 === 1
              ? '#F6D379'
              : r % 4 === 2
                ? '#E888FF'
                : '#6EE7E0';

        ctx.globalAlpha = streakAlpha;
        ctx.strokeStyle = streakColor;
        ctx.lineWidth = r % 3 === 0 ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(midX, midY, ex, ey);
        ctx.stroke();
      }

      // Crisp upper-crest Fresnel highlight rim along the top arch of the glass canopy
      ctx.globalAlpha = 0.42 + 0.14 * Math.sin(t * 5.2);
      ctx.strokeStyle = '#FFF7E8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0.018 * shipW, -0.115 * shipH);
      ctx.bezierCurveTo(
        0.085 * shipW, -0.225 * shipH,
        0.22 * shipW, -0.258 * shipH,
        0.32 * shipW, -0.155 * shipH
      );
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  private renderTitleWarpStreaks(
    ctx: CanvasRenderingContext2D,
    vpX: number,
    vpY: number,
    vpDist: number,
    fullTunnelLen: number,
    axisAngle: number,
    streakLimit: number,
    foregroundPass: boolean
  ): void {
    ctx.save();
    if (this.effectiveQuality === 'high') {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.lineCap = 'round';

    for (let i = 0; i < streakLimit; i++) {
      const ws = this.warpStreaks[i];
      if (ws.foreground !== foregroundPass) continue;

      const progress = 1 - ws.z;
      const rayAngle = axisAngle + Math.sin(ws.angle * 3.7) * 0.34;
      const cosA = Math.cos(rayAngle);
      const sinA = Math.sin(rayAngle);

      const rHead = vpDist * 0.38 + Math.pow(progress, 1.32) * fullTunnelLen * 0.92;
      const streakLen = (36 + ws.speed * 95) * (0.25 + Math.pow(progress, 1.05) * 1.25);
      const rTail = Math.max(0, rHead - streakLen);

      const x1 = vpX + cosA * rTail;
      const y1 = vpY + sinA * rTail;
      const x2 = vpX + cosA * rHead;
      const y2 = vpY + sinA * rHead;

      const fadeIn = Math.min(1, progress * 4.2);
      const fadeOut = Math.min(1, (1 - progress) * 2.6);
      const alpha = fadeIn * fadeOut * (foregroundPass ? 0.9 : 0.74);
      if (alpha <= 0.012) continue;

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ws.color;
      ctx.lineWidth = ws.thickness * (0.45 + progress * 1.15);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const dying = this.playerDying;
    const blink = !dying && this.biomeJumpT < 0 && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
    const dyingFlash = dying && Math.floor(this.playerDeathTimer * 24) % 3 === 0;
    const ws = this.renderWs;
    const wtX = this.renderWtX;
    const wtY = this.renderWtY;

    let px = p.x;
    let py = p.y;
    if (dying) {
      const intensity = 2.5 + (this.playerDeathTimer / 1.15) * 4.5;
      px += (Math.random() - 0.5) * intensity;
      py += (Math.random() - 0.5) * intensity;
    }

    ctx.setTransform(ws, 0, 0, ws, px * ws + wtX, py * ws + wtY);

    if (dying) {
      const ratio = Math.min(1, this.playerDeathTimer / 1.15);
      ctx.strokeStyle = getAlphaRgba('232, 93, 74', 0.35 + ratio * 0.55);
      ctx.lineWidth = 1.6 + ratio * 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 34 - ratio * 12, this.ambientTime * 8, this.ambientTime * 8 + Math.PI * 1.7);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (!dying && p.dashCooldown > 0) {
      const ratio = 1 - p.dashCooldown / p.dashMaxCooldown;
      ctx.strokeStyle = 'rgba(232, 184, 75, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    if (!dying && p.overdriveTimer > 0) {
      const pulse = 1 + Math.sin(this.ambientTime * 12) * 0.06;
      ctx.strokeStyle = SKIN_DEFS[this.getActiveSkinId()].comboGlowColor;
      ctx.globalAlpha = 0.68;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (!dying && this.bastilhaWaveShieldReady) {
      ctx.strokeStyle = 'rgba(122, 228, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    let repairProgress = 0;
    let repairEnvelope = 0;
    if (!dying && this.repairAnimTimer > 0) {
      const ratio = this.repairAnimTimer / this.repairAnimDuration;
      repairProgress = 1 - ratio;
      repairEnvelope = Math.min(1, repairProgress * 5) * Math.min(1, ratio * 2.4);
      if (this.effectiveQuality === 'medium') {
        const auraR = 36 - repairProgress * 8;
        ctx.fillStyle = getAlphaRgba('122, 228, 255', 0.18 * repairEnvelope);
        ctx.beginPath();
        ctx.arc(0, 0, auraR * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Contracting astrolabe pressurization & nanite seal ring
      ctx.strokeStyle = getAlphaRgba('122, 228, 255', 0.72 * repairEnvelope);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 34 - repairProgress * 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, repairProgress * 1.25));
      ctx.stroke();
    }

    const ca = Math.cos(p.angle);
    const sa = Math.sin(p.angle);
    const recoilDist = -p.recoil * 3.5;
    const shipWorldX = px + ca * recoilDist;
    const shipWorldY = py + sa * recoilDist;
    ctx.setTransform(
      ca * p.scaleX * ws,
      sa * p.scaleX * ws,
      -sa * p.scaleY * ws,
      ca * p.scaleY * ws,
      shipWorldX * ws + wtX,
      shipWorldY * ws + wtY
    );

    if (blink) {
      ctx.globalAlpha = 0.45;
    }

    this.drawShipHull(
      ctx,
      p.overdriveTimer > 0 || dying,
      dying
        ? 0.3
        : p.dashTimer > 0
          ? 1.4
          : this.biomeJumpT >= 0 && this.biomeJumpT < BIOME_JUMP_THRUSTER_SEC
            ? 1.85
            : 1,
      dyingFlash
    );

    // Progressive bluish scan-wave rim & medium non-gradient sweep (high additive glow runs in single batched pass)
    if (!dying && this.repairAnimTimer > 0 && this.effectiveQuality !== 'low') {
      ctx.globalAlpha = 1;
      if (this.effectiveQuality === 'medium') {
        const scanX = -22 + repairProgress * 46;
        const sweepSprite = this.getGlowSprite('#9CF2FF', 16);
        ctx.globalAlpha = 0.45 * repairEnvelope;
        ctx.drawImage(sweepSprite, scanX - 10, -15, 20, 30);
        ctx.globalAlpha = 1;
      }

      ctx.strokeStyle = getAlphaRgba('122, 228, 255', 0.55 * repairEnvelope);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
  }

  private drawShipHull(
    ctx: CanvasRenderingContext2D,
    overdrive: boolean,
    thrustScale: number,
    flashWhite: boolean
  ): void {
    const pair = this.getOrBuildActiveShipSpritePair();
    const skinDef = SKIN_DEFS[this.getActiveSkinId()];
    const thrusterDef = THRUSTER_COLOR_DEFS[this.getActiveThrusterColor()];
    const thrusterCore = thrusterDef.coreColor ?? skinDef.trailColor;
    const thrusterGlow = thrusterDef.glowColor ?? skinDef.comboGlowColor;

    // Thruster flame behind engine nozzle
    if (thrustScale > 0.1) {
      const flameLen = (11 + Math.sin(this.ambientTime * 42) * 3.5) * thrustScale;
      const nozzleX = pair ? -20 : -11;
      ctx.fillStyle = overdrive ? thrusterGlow : thrusterCore;
      ctx.beginPath();
      ctx.moveTo(nozzleX, -4.5);
      ctx.lineTo(nozzleX - flameLen, 0);
      ctx.lineTo(nozzleX, 4.5);
      ctx.closePath();
      ctx.fill();
    }

    if (pair) {
      const drawSize = 54;
      const downscaled = this.isCanvasDownscaled();
      ctx.rotate(Math.PI / 2);
      if (downscaled) ctx.imageSmoothingEnabled = false;
      ctx.drawImage(flashWhite ? pair.flash : pair.normal, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      if (downscaled) ctx.imageSmoothingEnabled = true;
      ctx.rotate(-Math.PI / 2);
      return;
    }

    // Vector fallback while sprite loads
    ctx.fillStyle = PALETTE.ivory;
    ctx.strokeStyle = overdrive ? PALETTE.coralBright : PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-11, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private renderDashTrails(ctx: CanvasRenderingContext2D): void {
    const minX = this.viewMinX;
    const maxX = this.viewMaxX;
    const minY = this.viewMinY;
    const maxY = this.viewMaxY;

    const skinDef = SKIN_DEFS[this.getActiveSkinId()];
    const thrusterDef = THRUSTER_COLOR_DEFS[this.getActiveThrusterColor()];
    ctx.strokeStyle = thrusterDef.coreColor ?? skinDef.trailColor;
    ctx.lineWidth = this.effectiveQuality === 'medium' ? 2.1 : 1.6;

    for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
      const node = this.dashTrailPool[i];
      if (!node.active) continue;
      const margin = node.radius * 1.2;
      if (node.x + margin < minX || node.x - margin > maxX || node.y + margin < minY || node.y - margin > maxY) {
        continue;
      }
      const alpha = Math.max(0, node.life / node.maxLife);
      ctx.globalAlpha = alpha * 0.72;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * (0.55 + 0.3 * alpha), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private releaseBossHullFallbackCache(): void {
    this.bossHullCacheMap.forEach((entry) => {
      entry.normal.width = 0;
      entry.normal.height = 0;
      entry.flash.width = 0;
      entry.flash.height = 0;
    });
    this.bossHullCacheMap.clear();
  }

  private clearActiveBossSprite(): void {
    this.bossSpriteLoadToken++;
    this.loadingBossSpriteKind = null;
    if (this.activeBossSprite) {
      this.activeBossSprite.normal.width = 0;
      this.activeBossSprite.normal.height = 0;
      this.activeBossSprite.flash.width = 0;
      this.activeBossSprite.flash.height = 0;
      this.activeBossSprite = null;
    }
    this.releaseBossHullFallbackCache();
  }

  private ensureBossSpriteLoaded(kind: BossKind): void {
    if (this.destroyed) return;
    if (this.activeBossSprite && this.activeBossSprite.kind === kind) return;
    if (this.loadingBossSpriteKind === kind) return;

    this.clearActiveBossSprite();
    this.loadingBossSpriteKind = kind;
    const token = this.bossSpriteLoadToken;
    const src = BOSS_SPRITE_URLS[kind];
    const maxDim = isMainBossKind(kind) ? 384 : 256;

    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    let processed = false;
    const handleReady = () => {
      if (processed || this.destroyed || token !== this.bossSpriteLoadToken) return;
      processed = true;
      this.profAsyncMarkers |= MARKER_IMAGE_LOAD;
      const aspect =
        img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
      const outW = aspect >= 1 ? maxDim : Math.max(1, Math.round(maxDim * aspect));
      const outH = aspect >= 1 ? Math.max(1, Math.round(maxDim / aspect)) : maxDim;

      const normal = document.createElement('canvas');
      normal.width = outW;
      normal.height = outH;
      const nctx = normal.getContext('2d');
      if (!nctx) {
        this.loadingBossSpriteKind = null;
        return;
      }
      nctx.drawImage(img, 0, 0, outW, outH);

      const flash = document.createElement('canvas');
      flash.width = outW;
      flash.height = outH;
      const fctx = flash.getContext('2d');
      if (!fctx) {
        normal.width = 0;
        normal.height = 0;
        this.loadingBossSpriteKind = null;
        return;
      }
      fctx.drawImage(normal, 0, 0);
      fctx.globalCompositeOperation = 'source-in';
      fctx.fillStyle = PALETTE.ivory;
      fctx.fillRect(0, 0, outW, outH);
      fctx.globalCompositeOperation = 'source-over';

      this.activeBossSprite = { kind, normal, flash };
      this.warmTextureToGpu(normal);
      this.warmTextureToGpu(flash);
      this.loadingBossSpriteKind = null;
      this.releaseBossHullFallbackCache();
    };
    img.onload = handleReady;
    img.onerror = () => {
      if (token === this.bossSpriteLoadToken) {
        this.loadingBossSpriteKind = null;
      }
    };
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().then(handleReady).catch(() => {
        // Fallback to onload handler
      });
    }
  }

  private ensureBossHullSprite(bossKind: BossKind, phase: number): BossHullCacheEntry | null {
    const dpr = Math.max(1, this.dpr);
    if (this.bossHullCacheDpr !== dpr) {
      this.bossHullCacheMap.clear();
      this.bossHullCacheQuality = this.effectiveQuality;
      this.bossHullCacheDpr = dpr;
    }

    const clampedPhase = isMainBossKind(bossKind) ? (phase >= 3 ? 3 : phase === 2 ? 2 : 1) : phase >= 2 ? 2 : 1;
    const key = `${bossKind}_${clampedPhase}`;
    const cached = this.bossHullCacheMap.get(key);
    if (cached) return cached;

    const r = BOSS_RADIUS_BY_KIND[bossKind];
    const entry = this.buildBossHullCacheEntry(bossKind, r, clampedPhase, dpr);
    if (entry) {
      this.bossHullCacheMap.set(key, entry);
    }
    return entry;
  }

  private buildBossHullCacheEntry(
    bossKind: BossKind,
    r: number,
    phase: number,
    dpr: number
  ): BossHullCacheEntry | null {
    this.profFrameMarkers |= MARKER_BOSS_CACHE;
    const logicalHalfSize = Math.ceil(r * 1.32);
    const pxSize = Math.max(2, Math.ceil(logicalHalfSize * 2 * dpr));

    const normal = document.createElement('canvas');
    normal.width = pxSize;
    normal.height = pxSize;
    const nctx = normal.getContext('2d');
    if (!nctx) return null;

    nctx.setTransform(dpr, 0, 0, dpr, logicalHalfSize * dpr, logicalHalfSize * dpr);
    this.renderBossHullVector(nctx, bossKind, r, phase, false);

    const flash = document.createElement('canvas');
    flash.width = pxSize;
    flash.height = pxSize;
    const fctx = flash.getContext('2d');
    if (!fctx) return null;

    fctx.drawImage(normal, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = PALETTE.ivory;
    fctx.fillRect(0, 0, pxSize, pxSize);
    fctx.globalCompositeOperation = 'source-over';

    return { normal, flash, logicalHalfSize };
  }

  private renderBossHullVector(
    ctx: CanvasRenderingContext2D,
    bossKind: BossKind,
    r: number,
    phase: number,
    isFlashing: boolean
  ): void {
    if (bossKind === 'REAPER') {
      // Twin-scythe stealth blade silhouette in dark slate + teal
      for (let side = -1; side <= 1; side += 2) {
        ctx.fillStyle = isFlashing ? PALETTE.ivory : '#0E2626';
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.teal;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(r * 1.15, side * r * 0.24);
        ctx.lineTo(r * 0.35, side * r * 0.96);
        ctx.lineTo(-r * 0.42, side * r * 1.02);
        ctx.lineTo(-r * 0.85, side * r * 0.56);
        ctx.lineTo(-r * 0.24, side * r * 0.48);
        ctx.lineTo(r * 0.32, side * r * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing leading blade edge
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#8EF7E6';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r * 1.08, side * r * 0.26);
        ctx.lineTo(r * 0.36, side * r * 0.9);
        ctx.stroke();
      }
      // Razor central fuselage
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#101D24';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.teal;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(r * 1.08, 0);
      ctx.lineTo(r * 0.12, -r * 0.36);
      ctx.lineTo(-r * 0.82, -r * 0.26);
      ctx.lineTo(-r * 0.58, 0);
      ctx.lineTo(-r * 0.82, r * 0.26);
      ctx.lineTo(r * 0.12, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Core collar
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#0A1A1E';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#8EF7E6';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (bossKind === 'PRISM_MOTHER') {
      // Crystalline hexagonal lattice + radiating prism spires in cyanBright
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#0C2135';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.cyanBright;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const dist = i % 2 === 0 ? r * 1.06 : r * 0.78;
        if (i === 0) ctx.moveTo(Math.cos(a) * dist, Math.sin(a) * dist);
        else ctx.lineTo(Math.cos(a) * dist, Math.sin(a) * dist);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal spokes (4-way cross matching attack)
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#B8F4FF';
      ctx.lineWidth = 1.7;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28);
        ctx.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98);
        ctx.stroke();

        ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.cyanBright;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
        ctx.lineTo(Math.cos(a + 0.22) * r * 0.72, Math.sin(a + 0.22) * r * 0.72);
        ctx.lineTo(Math.cos(a - 0.22) * r * 0.72, Math.sin(a - 0.22) * r * 0.72);
        ctx.closePath();
        ctx.fill();
      }

      // Inner diamond core housing
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#13304D';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.ivory;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.36, 0);
      ctx.lineTo(0, -r * 0.36);
      ctx.lineTo(-r * 0.36, 0);
      ctx.lineTo(0, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (bossKind === 'HYDRA') {
      // Tri-core organic-mechanical dread hull in obsidian plum + violet
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#20102A';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.violet;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const rad = i % 2 === 0 ? r * 0.96 : r * 0.74;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Three armored spine ribs connecting orbital head sockets
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        ctx.fillStyle = isFlashing ? PALETTE.ivory : '#341A44';
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : i < phase ? '#F6B2FF' : PALETTE.brassSoft;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(ca * r * 0.28 - sa * r * 0.14, sa * r * 0.28 + ca * r * 0.14);
        ctx.lineTo(ca * r * 1.04 - sa * r * 0.09, sa * r * 1.04 + ca * r * 0.09);
        ctx.lineTo(ca * r * 1.04 + sa * r * 0.09, sa * r * 1.04 - ca * r * 0.09);
        ctx.lineTo(ca * r * 0.28 + sa * r * 0.14, sa * r * 0.28 - ca * r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Central reactor collar
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#14091B';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.violet;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (bossKind === 'ECLIPSE') {
      // Eclipsed solar annulus monolith in dark charcoal + bronze corona plates
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#16110D';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.bronze;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 6 outer corona emitter fins
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        ctx.fillStyle = isFlashing ? PALETTE.ivory : '#2B1F14';
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ca * r * 0.72 - sa * r * 0.18, sa * r * 0.72 + ca * r * 0.18);
        ctx.lineTo(ca * r * 1.12 - sa * r * 0.08, sa * r * 1.12 + ca * r * 0.08);
        ctx.lineTo(ca * r * 1.12 + sa * r * 0.08, sa * r * 1.12 - ca * r * 0.08);
        ctx.lineTo(ca * r * 0.72 + sa * r * 0.18, sa * r * 0.72 - ca * r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Inner bronze annulus + dark event-horizon void
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#F2C166';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#07050A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const isMainBoss = bossKind === 'DREADNOUGHT';
    if (!isMainBoss) {
      // MINI BOSS ("Sentinela"): compact aggressive spear/shield silhouette in brass + coral
      // 1. Two short lateral cannons
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#2A2215';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 1.6;
      for (let side = -1; side <= 1; side += 2) {
        const cy = side * r * 0.44;
        ctx.beginPath();
        ctx.rect(r * 0.14, cy - r * 0.1, r * 0.72, r * 0.2);
        ctx.fill();
        ctx.stroke();

        // Coral muzzle collar
        ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coral;
        ctx.fillRect(r * 0.74, cy - r * 0.085, r * 0.14, r * 0.17);
        ctx.fillStyle = isFlashing ? PALETTE.ivory : '#2A2215';
      }

      // 2. Elongated pentagonal spear-shield main hull (nose at +r*1.03, body inside r*0.86)
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#1D1B17';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 1.03, 0);
      ctx.lineTo(r * 0.28, -r * 0.62);
      ctx.lineTo(-r * 0.64, -r * 0.56);
      ctx.lineTo(-r * 0.78, -r * 0.24);
      ctx.lineTo(-r * 0.62, 0);
      ctx.lineTo(-r * 0.78, r * 0.24);
      ctx.lineTo(-r * 0.64, r * 0.56);
      ctx.lineTo(r * 0.28, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3. Overlapping rear armor carapace & coral vents
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#2C2417';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brassSoft;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.06, -r * 0.38);
      ctx.lineTo(-r * 0.56, -r * 0.44);
      ctx.lineTo(-r * 0.68, 0);
      ctx.lineTo(-r * 0.56, r * 0.44);
      ctx.lineTo(r * 0.06, r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coral;
      ctx.fillRect(-r * 0.48, -r * 0.26, r * 0.22, r * 0.09);
      ctx.fillRect(-r * 0.48, r * 0.17, r * 0.22, r * 0.09);

      // 4. Overlapping forward V-shield plate & spear spine
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#3A2D18';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#F7D77E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.92, 0);
      ctx.lineTo(r * 0.22, -r * 0.44);
      ctx.lineTo(r * 0.06, 0);
      ctx.lineTo(r * 0.22, r * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(r * 0.32, 0);
      ctx.lineTo(r * 0.84, 0);
      ctx.stroke();

      // 5. Central brass reactor collar
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#181410';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    // BOSS ("Dreadnought"): Capital ship silhouette in coralBright + brass edges + #E888FF secondary core/details
    // 1. Wide swept wings / fins (extending up to r*1.14, <= 15% beyond hitbox radius)
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#24131E';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(r * 0.18, side * r * 0.62);
      ctx.lineTo(-r * 0.14, side * r * 1.05);
      ctx.lineTo(-r * 0.66, side * r * 1.14);
      ctx.lineTo(-r * 0.48, side * r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Coral wing spar & purple/pink #E888FF energy vein
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.04, side * r * 0.7);
      ctx.lineTo(-r * 0.48, side * r * 1.04);
      ctx.stroke();

      ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#E888FF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, side * r * 0.68);
      ctx.lineTo(-r * 0.48, side * r * 0.96);
      ctx.stroke();
    }

    // 2. Four heavy cannons (2 front + 2 rear, within r*1.12)
    for (let side = -1; side <= 1; side += 2) {
      // Front heavy cannon
      const fcy = side * r * 0.42;
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#2D1520';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.38, fcy - r * 0.09);
      ctx.lineTo(r * 1.11, fcy - r * 0.055);
      ctx.lineTo(r * 1.11, fcy + r * 0.055);
      ctx.lineTo(r * 0.38, fcy + r * 0.09);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
      ctx.fillRect(r * 0.56, fcy - r * 0.032, r * 0.34, r * 0.064);
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#E888FF';
      ctx.fillRect(r * 0.93, fcy - r * 0.04, r * 0.1, r * 0.08);

      // Rear angled cannon
      ctx.save();
      ctx.translate(-r * 0.46, side * r * 0.5);
      ctx.rotate(side * 2.72);
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#26141E';
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.rect(0, -r * 0.075, r * 0.6, r * 0.15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
      ctx.fillRect(r * 0.36, -r * 0.045, r * 0.18, r * 0.09);
      ctx.fillStyle = isFlashing ? PALETTE.ivory : '#E888FF';
      ctx.fillRect(r * 0.18, -r * 0.04, r * 0.1, r * 0.08);
      ctx.restore();
    }

    // 3. Main Hexagonal Capital Hull (solid core kept within r*0.90)
    ctx.fillStyle = isFlashing ? PALETTE.ivory : '#1B121D';
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.88, -r * 0.22);
    ctx.lineTo(r * 0.68, 0);
    ctx.lineTo(r * 0.88, r * 0.22);
    ctx.lineTo(r * 0.36, r * 0.74);
    ctx.lineTo(-r * 0.48, r * 0.7);
    ctx.lineTo(-r * 0.86, r * 0.32);
    ctx.lineTo(-r * 0.72, 0);
    ctx.lineTo(-r * 0.86, -r * 0.32);
    ctx.lineTo(-r * 0.48, -r * 0.7);
    ctx.lineTo(r * 0.36, -r * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass outer bevel trim
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(r * 0.8, -r * 0.2);
    ctx.lineTo(r * 0.34, -r * 0.68);
    ctx.lineTo(-r * 0.45, -r * 0.64);
    ctx.lineTo(-r * 0.78, -r * 0.3);
    ctx.moveTo(r * 0.8, r * 0.2);
    ctx.lineTo(r * 0.34, r * 0.68);
    ctx.lineTo(-r * 0.45, r * 0.64);
    ctx.lineTo(-r * 0.78, r * 0.3);
    ctx.stroke();

    // 4. Inner hexagonal dorsal armor deck
    ctx.fillStyle = isFlashing ? PALETTE.ivory : '#341623';
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, 0);
    ctx.lineTo(r * 0.24, -r * 0.46);
    ctx.lineTo(-r * 0.38, -r * 0.44);
    ctx.lineTo(-r * 0.6, 0);
    ctx.lineTo(-r * 0.38, r * 0.44);
    ctx.lineTo(r * 0.24, r * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward coral crest plates
    ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coralBright;
    ctx.beginPath();
    ctx.moveTo(r * 0.64, 0);
    ctx.lineTo(r * 0.26, -r * 0.22);
    ctx.lineTo(r * 0.34, 0);
    ctx.lineTo(r * 0.26, r * 0.22);
    ctx.closePath();
    ctx.fill();

    // 5. Purple/pink (#E888FF) energy conduits & secondary aft core
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : '#E888FF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, 0);
    ctx.lineTo(-r * 0.42, 0);
    ctx.moveTo(r * 0.16, -r * 0.22);
    ctx.lineTo(r * 0.52, -r * 0.42);
    ctx.moveTo(r * 0.16, r * 0.22);
    ctx.lineTo(r * 0.52, r * 0.42);
    ctx.stroke();

    // Aft secondary #E888FF core
    ctx.fillStyle = isFlashing ? PALETTE.ivory : '#E888FF';
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.055, 0, Math.PI * 2);
    ctx.fill();

    // 6. Phase 2 & Phase 3 glowing hull cracks baked into the cached sprite
    if (phase >= 2 && !isFlashing) {
      const crackOuter = phase >= 3 ? PALETTE.coralBright : PALETTE.coral;
      const crackInner = phase >= 3 ? '#FFFDF7' : '#E888FF';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawCracks = (wOuter: number, wInner: number) => {
        ctx.beginPath();
        // Forward-starboard fracture
        ctx.moveTo(r * 0.62, r * 0.18);
        ctx.lineTo(r * 0.4, r * 0.28);
        ctx.lineTo(r * 0.24, r * 0.48);
        ctx.lineTo(r * 0.08, r * 0.6);
        ctx.moveTo(r * 0.4, r * 0.28);
        ctx.lineTo(r * 0.28, r * 0.14);

        // Forward-port fracture
        ctx.moveTo(r * 0.52, -r * 0.34);
        ctx.lineTo(r * 0.28, -r * 0.26);
        ctx.lineTo(r * 0.12, -r * 0.48);
        ctx.moveTo(r * 0.28, -r * 0.26);
        ctx.lineTo(r * 0.16, -r * 0.16);

        // Aft deck fracture
        ctx.moveTo(-r * 0.18, -r * 0.28);
        ctx.lineTo(-r * 0.34, -r * 0.42);
        ctx.lineTo(-r * 0.56, -r * 0.34);
        ctx.moveTo(-r * 0.22, r * 0.32);
        ctx.lineTo(-r * 0.48, r * 0.46);
        ctx.lineTo(-r * 0.64, r * 0.26);

        if (phase >= 3) {
          ctx.moveTo(r * 0.34, r * 0.54);
          ctx.lineTo(r * 0.04, r * 0.7);
          ctx.moveTo(-r * 0.1, -r * 0.62);
          ctx.lineTo(-r * 0.36, -r * 0.66);
          ctx.moveTo(-r * 0.42, 0);
          ctx.lineTo(-r * 0.72, -r * 0.12);
          ctx.moveTo(-r * 0.42, 0);
          ctx.lineTo(-r * 0.7, r * 0.14);
        }

        ctx.strokeStyle = crackOuter;
        ctx.lineWidth = wOuter;
        ctx.stroke();

        ctx.strokeStyle = crackInner;
        ctx.lineWidth = wInner;
        ctx.stroke();
      };

      drawCracks(phase >= 3 ? 3.0 : 2.1, phase >= 3 ? 1.3 : 0.9);
    }

    // 7. Central armored reactor housing ring
    ctx.fillStyle = isFlashing ? PALETTE.ivory : '#190E16';
    ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private renderBossMuzzleCharge(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    glowColor: string,
    charge: number,
    isMedium: boolean,
    baseRadius: number
  ): void {
    if (isMedium) {
      ctx.globalAlpha = 0.4 + 0.45 * charge;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(mx, my, baseRadius * (0.42 + 0.36 * charge), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(mx, my, baseRadius * (0.16 + 0.16 * charge), 0, Math.PI * 2);
    ctx.fill();
  }

  private renderBossProcedural(
    ctx: CanvasRenderingContext2D,
    e: Enemy,
    isFlashing: boolean,
    ws: number,
    tx: number,
    ty: number
  ): void {
    const bossKind: BossKind =
      e.bossKind ?? (e.type === 'BOSS' ? 'DREADNOUGHT' : 'SENTINEL');
    const isMainBoss = isMainBossKind(bossKind);
    const bossColor = BOSS_PALETTE_COLOR[bossKind];
    const r = e.radius;
    const phase = e.phase ?? 1;
    const quality = this.effectiveQuality;
    const isHigh = quality === 'high';
    const isMedium = quality === 'medium';
    const isLow = quality === 'low';
    const isWindup = e.aiState === 'WINDUP';
    const spec = getBossPhaseStep(bossKind, phase, e.patternIndex ?? 0);
    const maxWindup = spec.windup;
    const windupCharge = isWindup ? Math.max(0, Math.min(1, 1 - e.aiTimer / maxWindup)) : 0;
    const bossAtk = bossKind === 'DREADNOUGHT' ? this.getBossAttackKind(phase, e.patternIndex ?? 0) : 0;
    const miniPat = bossKind === 'SENTINEL' ? (e.patternIndex ?? 0) % 2 : 0;

    // 0. Eclipse gravity zone ring (manual segmented arcs avoid setLineDash state flushes)
    if (bossKind === 'ECLIPSE' && !isLow) {
      ctx.globalAlpha = 0.2 + 0.08 * Math.sin(this.ambientTime * 3.0);
      ctx.strokeStyle = PALETTE.bronze;
      ctx.lineWidth = 1.6;
      const segs = 36;
      const step = (Math.PI * 2) / segs;
      const arcSpan = step * 0.56;
      ctx.beginPath();
      for (let s = 0; s < segs; s++) {
        const a0 = s * step;
        ctx.moveTo(Math.cos(a0) * ECLIPSE_PULL_RADIUS, Math.sin(a0) * ECLIPSE_PULL_RADIUS);
        ctx.arc(0, 0, ECLIPSE_PULL_RADIUS, a0, a0 + arcSpan);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 1. Windup telegraphs & active beams in world space
    if (bossKind === 'ECLIPSE' && e.aiState === 'ACTION' && (e.bossSubStep ?? 0) === 0) {
      const beamAngle = e.bossAngle2 ?? e.targetAngle;
      const beamCount = phase >= 2 ? 2 : 1;
      for (let bIdx = 0; bIdx < beamCount; bIdx++) {
        const a = beamAngle + bIdx * Math.PI;
        const ct = Math.cos(a);
        const st = Math.sin(a);
        ctx.setTransform(ct * ws, st * ws, -st * ws, ct * ws, tx, ty);
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = PALETTE.bronze;
        ctx.fillRect(r * 0.45, -ECLIPSE_LASER_HALF_WIDTH * 1.4, ECLIPSE_LASER_LENGTH - r * 0.45, ECLIPSE_LASER_HALF_WIDTH * 2.8);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#FFE4A6';
        ctx.fillRect(r * 0.45, -ECLIPSE_LASER_HALF_WIDTH * 0.45, ECLIPSE_LASER_LENGTH - r * 0.45, ECLIPSE_LASER_HALF_WIDTH * 0.9);
        ctx.globalAlpha = 1;
      }
      ctx.setTransform(ws, 0, 0, ws, tx, ty);
    }

    if (isWindup) {
      const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * 34);
      if (bossKind === 'REAPER' || (bossKind === 'DREADNOUGHT' && bossAtk === 2)) {
        const ct = Math.cos(e.targetAngle);
        const st = Math.sin(e.targetAngle);
        ctx.setTransform(ct * ws, st * ws, -st * ws, ct * ws, tx, ty);
        ctx.strokeStyle = bossKind === 'REAPER' ? 'rgba(62, 193, 176, 0.8)' : 'rgba(255, 123, 102, 0.7)';
        ctx.lineWidth = 3;
        const maxLen = bossKind === 'REAPER' ? 320 : 440;
        ctx.beginPath();
        for (let d = r; d < maxLen; d += 19) {
          ctx.moveTo(d, 0);
          ctx.lineTo(Math.min(maxLen, d + 12), 0);
        }
        ctx.stroke();
        ctx.setTransform(ws, 0, 0, ws, tx, ty);
      } else if (bossKind === 'ECLIPSE') {
        if ((e.bossSubStep ?? 0) === 1) {
          ctx.globalAlpha = 0.45 + 0.4 * pulse;
          ctx.strokeStyle = PALETTE.bronze;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, r + 22 + pulse * 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else {
          const beamCount = phase >= 2 ? 2 : 1;
          for (let bIdx = 0; bIdx < beamCount; bIdx++) {
            const a = e.targetAngle + bIdx * Math.PI;
            const ct = Math.cos(a);
            const st = Math.sin(a);
            ctx.setTransform(ct * ws, st * ws, -st * ws, ct * ws, tx, ty);
            ctx.globalAlpha = 0.45 + 0.45 * pulse;
            ctx.strokeStyle = PALETTE.bronze;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let d = r * 0.6; d < ECLIPSE_LASER_LENGTH; d += 22) {
              ctx.moveTo(d, 0);
              ctx.lineTo(Math.min(ECLIPSE_LASER_LENGTH, d + 14), 0);
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.setTransform(ws, 0, 0, ws, tx, ty);
        }
      } else if (bossKind === 'PRISM_MOTHER' || bossKind === 'HYDRA' || (bossKind === 'DREADNOUGHT' && bossAtk === 1)) {
        ctx.globalAlpha = 0.45 + 0.45 * pulse;
        ctx.strokeStyle = bossColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r + 16 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (bossKind === 'DREADNOUGHT') {
        const ct = Math.cos(e.targetAngle);
        const st = Math.sin(e.targetAngle);
        ctx.setTransform(ct * ws, st * ws, -st * ws, ct * ws, tx, ty);
        ctx.globalAlpha = 0.5 + 0.45 * pulse;
        ctx.strokeStyle = PALETTE.brass;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 15, -0.58, 0.58);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.setTransform(ws, 0, 0, ws, tx, ty);
      } else {
        const ct = Math.cos(e.targetAngle);
        const st = Math.sin(e.targetAngle);
        ctx.setTransform(ct * ws, st * ws, -st * ws, ct * ws, tx, ty);
        ctx.globalAlpha = 0.5 + 0.45 * pulse;
        ctx.strokeStyle = PALETTE.coralBright;
        ctx.lineWidth = 2;
        if (miniPat === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, r + 12, -0.46, 0.46);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(r * 0.96, 0, 8 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.setTransform(ws, 0, 0, ws, tx, ty);
      }
    }

    // 2. Boss & Mini Boss Outer Aura — STRICTLY 'high' quality only
    if (isHigh) {
      const auraPulseFreq = isMainBoss ? (phase >= 3 ? 16 : phase === 2 ? 7 : 3.8) : 3.2;
      const auraPulse = 0.5 + 0.5 * Math.sin(this.ambientTime * auraPulseFreq);
      const auraSprite = this.getGlowSprite(bossColor, r * (isMainBoss ? 1.72 : 1.38));
      const auraR = r * (isMainBoss ? (phase >= 3 ? 1.72 + 0.24 * auraPulse : 1.54 + 0.14 * auraPulse) : 1.28 + 0.08 * auraPulse);
      ctx.globalAlpha =
        (isMainBoss
          ? phase >= 3
            ? 0.48 + 0.2 * auraPulse
            : phase === 2
              ? 0.38 + 0.12 * auraPulse
              : 0.32 + 0.08 * auraPulse
          : 0.24 + 0.06 * auraPulse) +
        windupCharge * 0.12;
      ctx.drawImage(auraSprite, -auraR, -auraR, auraR * 2, auraR * 2);
      ctx.globalAlpha = 1;
    }

    // 3. Astrolabe Rings (secondary rings strictly omitted in 'low')
    if (isMainBoss) {
      const outerSpeed = phase >= 3 ? 1.55 : phase === 2 ? 1.15 : 0.62;
      const outerRot = e.spin * outerSpeed;
      const co = Math.cos(outerRot);
      const so = Math.sin(outerRot);
      ctx.setTransform(co * ws, so * ws, -so * ws, co * ws, tx, ty);
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : bossColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.0, 0, Math.PI * 2);
      ctx.stroke();

      if (!isLow) {
        const innerRot = -e.spin * (phase >= 2 ? 1.15 : 0.85);
        const ci = Math.cos(innerRot);
        const si = Math.sin(innerRot);
        ctx.setTransform(ci * ws, si * ws, -si * ws, ci * ws, tx, ty);
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.brass;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.6;
        const innerR = r * 0.76;
        const segs = 16;
        const step = (Math.PI * 2) / segs;
        const arcSpan = step * 0.57;
        ctx.beginPath();
        for (let s = 0; s < segs; s++) {
          const a0 = s * step;
          ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
          ctx.arc(0, 0, innerR, a0, a0 + arcSpan);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else if (!isLow) {
      const miniRot = e.spin * 0.45;
      const cm = Math.cos(miniRot);
      const sm = Math.sin(miniRot);
      ctx.setTransform(cm * ws, sm * ws, -sm * ws, cm * ws, tx, ty);
      ctx.strokeStyle = isFlashing ? PALETTE.ivory : bossColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Single-active transparent WebP boss sprite rotated by e.angle + Math.PI / 2 (vector fallback while loading)
    const bossSprite =
      this.activeBossSprite && this.activeBossSprite.kind === bossKind
        ? this.activeBossSprite
        : null;
    if (!bossSprite) {
      this.ensureBossSpriteLoaded(bossKind);
    }

    const ce = Math.cos(e.angle);
    const se = Math.sin(e.angle);
    if (bossSprite) {
      // WebP boss sprites point UP (North); e.angle + Math.PI / 2 -> cos = -se, sin = ce
      ctx.setTransform(-se * ws, ce * ws, -ce * ws, -se * ws, tx, ty);
      const img = isFlashing ? bossSprite.flash : bossSprite.normal;
      const hs = r * 1.32;
      ctx.drawImage(img, -hs, -hs, hs * 2, hs * 2);
      ctx.setTransform(ce * ws, se * ws, -se * ws, ce * ws, tx, ty);
    } else {
      ctx.setTransform(ce * ws, se * ws, -se * ws, ce * ws, tx, ty);
      const hullSprite = this.ensureBossHullSprite(bossKind, phase);
      if (hullSprite) {
        const img = isFlashing ? hullSprite.flash : hullSprite.normal;
        const hs = hullSprite.logicalHalfSize;
        ctx.drawImage(img, -hs, -hs, hs * 2, hs * 2);
      } else {
        this.renderBossHullVector(ctx, bossKind, r, phase, isFlashing);
      }
    }

    // 4b. Hydra's 3 rotating orbital firing heads (fallback only; WebP already renders all three jaws)
    if (bossKind === 'HYDRA' && !bossSprite) {
      ctx.setTransform(ws, 0, 0, ws, tx, ty);
      const orbitR = r * 1.18;
      const baseRot = e.bossAngle2 ?? 0;
      for (let h = 0; h < 3; h++) {
        const ha = baseRot + (h * Math.PI * 2) / 3;
        const hx = Math.cos(ha) * orbitR;
        const hy = Math.sin(ha) * orbitR;
        const active = h < phase;
        ctx.fillStyle = isFlashing ? PALETTE.ivory : active ? '#3E1B52' : '#1E1626';
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : active ? PALETTE.violet : 'rgba(244,239,230,0.3)';
        ctx.lineWidth = active ? 2.1 : 1.4;
        ctx.beginPath();
        ctx.arc(hx, hy, active ? 11 + windupCharge * 2.5 : 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (active) {
          ctx.fillStyle = isWindup ? PALETTE.ivory : '#F6B2FF';
          ctx.beginPath();
          ctx.arc(hx, hy, 4.5 + windupCharge * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.setTransform(ce * ws, se * ws, -se * ws, ce * ws, tx, ty);
    }

    // 5. Dynamic Pulsating Reactor Core
    const corePulseFreq = isMainBoss ? (phase >= 3 ? 18 : phase === 2 ? 10 : 6) : 7;
    const corePulse = 1 + (isMainBoss && phase >= 3 ? 0.16 : 0.1) * Math.sin(this.ambientTime * corePulseFreq);
    const coreR = r * (isMainBoss ? 0.23 : 0.22) * corePulse * (1 + windupCharge * 0.22);

    if (isMedium) {
      const coreGlowColor = isMainBoss && phase >= 3 ? '#FFFFFF' : bossColor;
      const coreGlowR = coreR * (isWindup ? 2.0 + 1.0 * windupCharge : phase >= 3 ? 2.0 : 1.55);
      ctx.globalAlpha = isWindup ? 0.5 + 0.4 * windupCharge : phase >= 3 ? 0.65 : 0.42;
      const cg = this.getGlowSprite(coreGlowColor, isMainBoss ? 32 : 24);
      ctx.drawImage(cg, -coreGlowR, -coreGlowR, coreGlowR * 2, coreGlowR * 2);
      ctx.globalAlpha = 1;
    }

    // Solid vector core circles only in procedural fallback so WebP core art (incl. Eclipse singularity) stays clear
    if (!bossSprite) {
      if (bossKind === 'ECLIPSE') {
        ctx.fillStyle = '#07050A';
        ctx.strokeStyle = isFlashing ? PALETTE.ivory : PALETTE.bronze;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isWindup ? PALETTE.ivory : '#F2C166';
        ctx.beginPath();
        ctx.arc(0, 0, coreR * (isWindup ? 0.48 + 0.2 * windupCharge : 0.34), 0, Math.PI * 2);
        ctx.fill();
      } else if (isMainBoss && phase >= 3) {
        ctx.fillStyle = isFlashing ? PALETTE.ivory : bossColor;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 0.64, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = isFlashing ? PALETTE.ivory : bossColor;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.ivory;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * (isWindup ? 0.52 + 0.18 * windupCharge : 0.44), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Firing cannon charge cores during WINDUP for Dreadnought & Sentinel
    if (isWindup && (bossKind === 'DREADNOUGHT' || bossKind === 'SENTINEL')) {
      if (bossKind === 'DREADNOUGHT') {
        if (bossAtk === 0 || bossAtk === 3) {
          this.renderBossMuzzleCharge(ctx, r * 1.11, -r * 0.42, PALETTE.coralBright, windupCharge, isMedium, 13);
          this.renderBossMuzzleCharge(ctx, r * 1.11, r * 0.42, PALETTE.coralBright, windupCharge, isMedium, 13);
        } else if (bossAtk === 1) {
          this.renderBossMuzzleCharge(ctx, r * 1.11, -r * 0.42, PALETTE.coralBright, windupCharge, isMedium, 13);
          this.renderBossMuzzleCharge(ctx, r * 1.11, r * 0.42, PALETTE.coralBright, windupCharge, isMedium, 13);
          this.renderBossMuzzleCharge(ctx, -r * 1.0, -r * 0.72, '#E888FF', windupCharge, isMedium, 12);
          this.renderBossMuzzleCharge(ctx, -r * 1.0, r * 0.72, '#E888FF', windupCharge, isMedium, 12);
        } else {
          this.renderBossMuzzleCharge(ctx, -r * 1.0, -r * 0.72, PALETTE.coralBright, windupCharge, isMedium, 14);
          this.renderBossMuzzleCharge(ctx, -r * 1.0, r * 0.72, PALETTE.coralBright, windupCharge, isMedium, 14);
        }
      } else if (miniPat === 0) {
        this.renderBossMuzzleCharge(ctx, r * 0.88, -r * 0.44, PALETTE.coralBright, windupCharge, isMedium, 10);
        this.renderBossMuzzleCharge(ctx, r * 0.88, r * 0.44, PALETTE.coralBright, windupCharge, isMedium, 10);
      } else {
        this.renderBossMuzzleCharge(ctx, r * 1.0, 0, PALETTE.coralBright, windupCharge, isMedium, 12);
      }
    }
  }

  private getEnemyThrusterSprite(
    type: EnemyType,
    boostVariant: 0 | 1,
    quality: EffectiveQuality
  ): EnemyThrusterSpriteEntry {
    const key = `${type}_${boostVariant}_${quality}`;
    const existing = this.enemyThrusterCache.get(key);
    if (existing) return existing;

    const logicalW = 76;
    const logicalH = 56;
    const originX = 56;
    const originY = 28;
    const texScale = quality === 'low' ? 0.85 : quality === 'medium' ? 1.0 : 1.25;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * texScale);
    canvas.height = Math.round(logicalH * texScale);
    const tctx = canvas.getContext('2d');

    if (tctx) {
      tctx.scale(texScale, texScale);
      tctx.translate(originX, originY);
      const bucket = ENEMY_TYPE_TO_BUCKET[type];
      const drawSize = ENEMY_DRAW_SIZE_BY_BUCKET[bucket];
      const drawPlume = (
        nx: number,
        ny: number,
        len: number,
        halfW: number,
        outerColor: string,
        glowColor: string,
        glowAlpha: number
      ) => {
        if (quality === 'high') {
          const haloR = len * 0.85;
          const glowSprite = this.getGlowSprite(glowColor, haloR);
          tctx.globalAlpha = glowAlpha;
          tctx.drawImage(
            glowSprite,
            nx - len * 0.25 - haloR,
            ny - haloR,
            haloR * 2,
            haloR * 2
          );
          tctx.globalAlpha = 1;
        } else if (quality === 'medium') {
          tctx.globalAlpha = glowAlpha;
          tctx.fillStyle = glowColor;
          tctx.beginPath();
          tctx.arc(nx - len * 0.25, ny, len * 0.55, 0, Math.PI * 2);
          tctx.fill();
          tctx.globalAlpha = 1;
        }
        tctx.fillStyle = outerColor;
        tctx.beginPath();
        tctx.moveTo(nx, ny - halfW);
        tctx.lineTo(nx - len, ny);
        tctx.lineTo(nx, ny + halfW);
        tctx.closePath();
        tctx.fill();

        tctx.fillStyle = PALETTE.ivory;
        tctx.beginPath();
        tctx.moveTo(nx, ny - halfW * 0.45);
        tctx.lineTo(nx - len * 0.56, ny);
        tctx.lineTo(nx, ny + halfW * 0.45);
        tctx.closePath();
        tctx.fill();
      };

      if (type === 'STRIKER') {
        const nozzleX = -drawSize * 0.34;
        const mainLen = boostVariant === 1 ? 24 : 15.5;
        drawPlume(nozzleX, 0, mainLen, 4.6, PALETTE.coral, PALETTE.coral, 0.42);
        drawPlume(nozzleX + 4, -drawSize * 0.17, mainLen * 0.55, 2.4, PALETTE.coralBright, PALETTE.coralBright, 0.28);
        drawPlume(nozzleX + 4, drawSize * 0.17, mainLen * 0.55, 2.4, PALETTE.coralBright, PALETTE.coralBright, 0.28);
      } else if (type === 'LANCER') {
        const nozzleX = -drawSize * 0.35;
        const mainLen = boostVariant === 1 ? 23 : 15;
        const offsetY = drawSize * 0.12;
        drawPlume(nozzleX, -offsetY, mainLen, 3.6, PALETTE.coralBright, PALETTE.violet, 0.4);
        drawPlume(nozzleX, offsetY, mainLen, 3.6, PALETTE.coralBright, PALETTE.violet, 0.4);
      } else if (type === 'BASTION') {
        const nozzleX = -drawSize * 0.35;
        const len = 14.5;
        const offsetY = drawSize * 0.16;
        drawPlume(nozzleX, -offsetY, len, 4.8, PALETTE.brass, PALETTE.brass, 0.38);
        drawPlume(nozzleX, offsetY, len, 4.8, PALETTE.brass, PALETTE.brass, 0.38);
      } else if (type === 'AEGIS') {
        const nozzleX = -drawSize * 0.36;
        const len = 15.5;
        const offsetY = drawSize * 0.15;
        drawPlume(nozzleX, -offsetY, len, 4.8, PALETTE.coralBright, PALETTE.brass, 0.4);
        drawPlume(nozzleX, offsetY, len, 4.8, PALETTE.coralBright, PALETTE.brass, 0.4);
      } else if (type === 'SPLITTER') {
        const nozzleX = -drawSize * 0.34;
        const len = 13;
        drawPlume(nozzleX, 0, len * 1.1, 3.6, PALETTE.teal, PALETTE.teal, 0.4);
        drawPlume(nozzleX + 3, -drawSize * 0.18, len * 0.75, 2.5, PALETTE.teal, PALETTE.teal, 0.3);
        drawPlume(nozzleX + 3, drawSize * 0.18, len * 0.75, 2.5, PALETTE.teal, PALETTE.teal, 0.3);
      } else if (type === 'PRISM') {
        const nozzleX = -drawSize * 0.34;
        const len = 13.5;
        drawPlume(nozzleX, 0, len * 1.1, 3.6, PALETTE.cyanBright, PALETTE.cyanBright, 0.42);
        drawPlume(nozzleX + 4, -drawSize * 0.2, len * 0.75, 2.5, PALETTE.cyanBright, PALETTE.cyanBright, 0.32);
        drawPlume(nozzleX + 4, drawSize * 0.2, len * 0.75, 2.5, PALETTE.cyanBright, PALETTE.cyanBright, 0.32);
      } else if (type === 'WRAITH') {
        const nozzleX = -drawSize * 0.33;
        const len = 14;
        const offsetY = drawSize * 0.14;
        drawPlume(nozzleX, -offsetY, len, 3.2, PALETTE.violet, PALETTE.violet, 0.42);
        drawPlume(nozzleX, offsetY, len, 3.2, PALETTE.violet, PALETTE.violet, 0.42);
      } else {
        const nozzleX = -drawSize * 0.33;
        const len = type === 'MINI_SCOUT' ? 9.5 : 13;
        const halfW = type === 'MINI_SCOUT' ? 2.2 : 3.1;
        const offsetY = drawSize * 0.13;
        drawPlume(nozzleX, -offsetY, len, halfW, PALETTE.brass, PALETTE.brass, 0.34);
        drawPlume(nozzleX, offsetY, len, halfW, PALETTE.brass, PALETTE.brass, 0.34);
      }
    }

    const entry: EnemyThrusterSpriteEntry = { canvas, originX, originY, logicalW, logicalH };
    this.enemyThrusterCache.set(key, entry);
    return entry;
  }

  private getCombinedEnemySprite(
    type: EnemyType,
    boostVariant: 0 | 1,
    isFlashing: boolean,
    quality: EffectiveQuality
  ): EnemyThrusterSpriteEntry | null {
    if (type === 'MINI_BOSS' || type === 'BOSS') return null;
    const spriteKey: keyof typeof SPRITE_URLS =
      type === 'MINI_SCOUT' ? 'SCOUT' : (type as keyof typeof SPRITE_URLS);
    const pair = this.sprites[spriteKey];
    if (!pair) return null;

    const key = `${type}_${boostVariant}_${isFlashing ? 1 : 0}_${quality}`;
    const existing = this.enemyCombinedCache.get(key);
    if (existing) return existing;

    const bucket = ENEMY_TYPE_TO_BUCKET[type];
    const drawSize = ENEMY_DRAW_SIZE_BY_BUCKET[bucket];
    const halfDraw = drawSize * 0.5;
    const ts = this.getEnemyThrusterSprite(type, boostVariant, quality);

    const minX = Math.min(-ts.originX, -halfDraw);
    const maxX = Math.max(ts.logicalW - ts.originX, halfDraw);
    const minY = Math.min(-ts.originY, -halfDraw);
    const maxY = Math.max(ts.logicalH - ts.originY, halfDraw);
    const logicalW = maxX - minX;
    const logicalH = maxY - minY;
    const originX = -minX;
    const originY = -minY;
    const texScale = quality === 'low' ? 0.85 : quality === 'medium' ? 1.0 : 1.25;

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.ceil(logicalW * texScale));
    canvas.height = Math.max(2, Math.ceil(logicalH * texScale));
    const cctx = canvas.getContext('2d');
    if (cctx) {
      cctx.scale(texScale, texScale);
      cctx.translate(originX, originY);
      cctx.drawImage(ts.canvas, -ts.originX, -ts.originY, ts.logicalW, ts.logicalH);
      cctx.rotate(Math.PI / 2);
      cctx.drawImage(
        isFlashing ? pair.flash : pair.normal,
        -halfDraw,
        -halfDraw,
        drawSize,
        drawSize
      );
    }

    const entry: EnemyThrusterSpriteEntry = { canvas, originX, originY, logicalW, logicalH };
    this.enemyCombinedCache.set(key, entry);
    return entry;
  }

  private getEnemyRotatedSheet(
    type: EnemyType,
    quality: EffectiveQuality
  ): RotatedSpriteSheet | null {
    if (type === 'MINI_BOSS' || type === 'BOSS') return null;
    const key = `${type}_${quality}`;
    const existing = this.enemyRotatedSheetCache.get(key);
    if (existing) return existing;

    const combined = this.getCombinedEnemySprite(type, 0, false, quality);
    if (!combined) return null;

    const frames = 24;
    const maxDx = Math.max(combined.originX, combined.logicalW - combined.originX);
    const maxDy = Math.max(combined.originY, combined.logicalH - combined.originY);
    const halfSpan = Math.ceil(Math.hypot(maxDx, maxDy));
    const logicalSize = halfSpan * 2;
    const sheetScale = quality === 'low' ? 0.65 : quality === 'medium' ? 0.78 : 0.88;
    const cellPx = Math.min(76, Math.max(32, Math.round(logicalSize * sheetScale)));
    const drawScale = cellPx / logicalSize;

    const canvas = document.createElement('canvas');
    canvas.width = cellPx * frames;
    canvas.height = cellPx;
    const sctx = canvas.getContext('2d');
    if (!sctx) return null;

    const step = (Math.PI * 2) / frames;
    for (let f = 0; f < frames; f++) {
      sctx.save();
      sctx.translate(f * cellPx + cellPx * 0.5, cellPx * 0.5);
      sctx.scale(drawScale, drawScale);
      sctx.rotate(f * step);
      sctx.drawImage(
        combined.canvas,
        -combined.originX,
        -combined.originY,
        combined.logicalW,
        combined.logicalH
      );
      sctx.restore();
    }

    const sheet: RotatedSpriteSheet = {
      canvas,
      frames,
      cellPx,
      logicalSize,
      half: halfSpan,
    };
    this.enemyRotatedSheetCache.set(key, sheet);
    return sheet;
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    const ws = this.renderWs;
    const wtX = this.renderWtX;
    const wtY = this.renderWtY;
    const cullMinX = this.viewMinX - 40;
    const cullMaxX = this.viewMaxX + 40;
    const cullMinY = this.viewMinY - 40;
    const cullMaxY = this.viewMaxY + 40;
    const quality = this.effectiveQuality;
    const downscaled = this.isCanvasDownscaled();

    for (let b = 0; b < 11; b++) {
      this.enemyRenderBuckets[b].length = 0;
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const extraMargin =
        e.type === 'BOSS'
          ? e.aiState === 'WINDUP'
            ? 420
            : e.radius
          : e.type === 'MINI_BOSS'
            ? e.radius
            : (e.type === 'STRIKER' || e.type === 'LANCER') && e.aiState === 'WINDUP'
              ? 360
              : 0;
      if (
        e.x + extraMargin < cullMinX ||
        e.x - extraMargin > cullMaxX ||
        e.y + extraMargin < cullMinY ||
        e.y - extraMargin > cullMaxY
      ) {
        continue;
      }
      this.enemyRenderBuckets[ENEMY_TYPE_TO_BUCKET[e.type]].push(e);
    }

    let transformDirty = false;
    let smoothingDisabled = false;
    const chargeScratch = this.enemyChargeScratch;
    const hpBarScratch = this.enemyHpBarScratch;
    chargeScratch.length = 0;
    hpBarScratch.length = 0;

    for (let b = 0; b < 11; b++) {
      const bucket = this.enemyRenderBuckets[b];
      const count = bucket.length;
      if (count === 0) continue;

      if (b >= 9) {
        if (smoothingDisabled) {
          ctx.imageSmoothingEnabled = true;
          smoothingDisabled = false;
        }
        for (let i = 0; i < count; i++) {
          const e = bucket[i];
          const isFlashing = e.hitFlash > 0;
          const shake =
            e.aiState === 'WINDUP' ? Math.sin(this.ambientTime * 68 + e.id * 17) * 1.75 : 0;
          const tx = (e.x + shake) * ws + wtX;
          const ty = (e.y + shake) * ws + wtY;
          ctx.setTransform(ws, 0, 0, ws, tx, ty);
          transformDirty = true;
          this.renderBossProcedural(ctx, e, isFlashing, ws, tx, ty);
        }
        continue;
      }

      const enemyType = ENEMY_RENDER_TYPES[b];
      const spriteKey: keyof typeof SPRITE_URLS =
        enemyType === 'MINI_SCOUT' ? 'SCOUT' : (enemyType as keyof typeof SPRITE_URLS);
      const pair = this.sprites[spriteKey];
      const drawSize = ENEMY_DRAW_SIZE_BY_BUCKET[b];
      const halfDraw = drawSize * 0.5;
      const combinedDefault = this.getCombinedEnemySprite(enemyType, 0, false, quality);
      const rotatedSheet = combinedDefault ? this.getEnemyRotatedSheet(enemyType, quality) : null;
      const hasBoostVar = enemyType === 'STRIKER' || enemyType === 'LANCER';
      const combinedBoost = hasBoostVar
        ? this.getCombinedEnemySprite(enemyType, 1, false, quality)
        : null;
      const defaultThruster = combinedDefault
        ? null
        : this.getEnemyThrusterSprite(enemyType, 0, quality);
      const boostThruster =
        combinedDefault || !hasBoostVar
          ? null
          : this.getEnemyThrusterSprite(enemyType, 1, quality);
      const angleToEnemyFrame = rotatedSheet ? rotatedSheet.frames / (Math.PI * 2) : 0;

      if ((downscaled || this.isLowMemDevice) && pair && !smoothingDisabled) {
        ctx.imageSmoothingEnabled = false;
        smoothingDisabled = true;
      }

      const hasHpBar =
        enemyType === 'BASTION' ||
        enemyType === 'SPLITTER' ||
        enemyType === 'AEGIS' ||
        enemyType === 'PRISM';
      const canChargeRing =
        enemyType === 'BASTION' || enemyType === 'AEGIS' || enemyType === 'PRISM';

      for (let i = 0; i < count; i++) {
        const e = bucket[i];
        const isFlashing = e.hitFlash > 0;
        const shake =
          e.aiState === 'WINDUP' ? Math.sin(this.ambientTime * 68 + e.id * 17) * 1.75 : 0;
        const ex = e.x + shake;
        const ey = e.y + shake;

        // Telegraph line for STRIKER / LANCER windup (manual segmented path avoids setLineDash state flushes)
        if ((enemyType === 'STRIKER' || enemyType === 'LANCER') && e.aiState === 'WINDUP') {
          const tx = ex * ws + wtX;
          const ty = ey * ws + wtY;
          const pulse = 0.45 + 0.55 * Math.sin(this.ambientTime * 36);
          const cosT = Math.cos(e.targetAngle);
          const sinT = Math.sin(e.targetAngle);
          ctx.setTransform(cosT * ws, sinT * ws, -sinT * ws, cosT * ws, tx, ty);
          transformDirty = true;
          ctx.strokeStyle =
            enemyType === 'LANCER'
              ? getAlphaRgba('232, 136, 255', 0.62 * pulse)
              : getAlphaRgba('232, 93, 74', 0.58 * pulse);
          ctx.lineWidth = enemyType === 'LANCER' ? 1.8 : 1.6;
          const step = quality === 'low' ? 22 : 14;
          const dashLen = quality === 'low' ? 12 : 8;
          const maxLen = enemyType === 'LANCER' ? 420 : 360;
          ctx.beginPath();
          for (let d = e.radius; d < maxLen; d += step) {
            ctx.moveTo(d, 0);
            ctx.lineTo(Math.min(maxLen, d + dashLen), 0);
          }
          ctx.stroke();
        }

        // Defer charging telegraph aura for batched axis-aligned pass
        if (canChargeRing && e.aiState === 'WINDUP') {
          chargeScratch.push(e);
        }

        if (combinedDefault) {
          const isBoost =
            combinedBoost !== null && (e.aiState === 'WINDUP' || e.aiState === 'ACTION');
          // Fast path: axis-aligned 24-frame pre-rotated sprite sheet -> ZERO setTransform per enemy
          if (rotatedSheet && !isFlashing && !isBoost) {
            if (transformDirty) {
              ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
              transformDirty = false;
            }
            const rawFrame = Math.round(e.angle * angleToEnemyFrame) % rotatedSheet.frames;
            const frame = rawFrame < 0 ? rawFrame + rotatedSheet.frames : rawFrame;
            ctx.drawImage(
              rotatedSheet.canvas,
              frame * rotatedSheet.cellPx,
              0,
              rotatedSheet.cellPx,
              rotatedSheet.cellPx,
              ex - rotatedSheet.half,
              ey - rotatedSheet.half,
              rotatedSheet.logicalSize,
              rotatedSheet.logicalSize
            );
            if (hasHpBar && e.hp < e.maxHp) {
              hpBarScratch.push(e);
            }
            continue;
          }

          const tx = ex * ws + wtX;
          const ty = ey * ws + wtY;
          const cosA = Math.cos(e.angle);
          const sinA = Math.sin(e.angle);
          const spriteEntry = isFlashing
            ? (this.getCombinedEnemySprite(enemyType, isBoost ? 1 : 0, true, quality) ??
              combinedDefault)
            : isBoost
              ? combinedBoost!
              : combinedDefault;
          ctx.setTransform(cosA * ws, sinA * ws, -sinA * ws, cosA * ws, tx, ty);
          transformDirty = true;
          ctx.drawImage(
            spriteEntry.canvas,
            -spriteEntry.originX,
            -spriteEntry.originY,
            spriteEntry.logicalW,
            spriteEntry.logicalH
          );
          if (hasHpBar && e.hp < e.maxHp) {
            hpBarScratch.push(e);
          }
          continue;
        }

        const tx = ex * ws + wtX;
        const ty = ey * ws + wtY;
        const cosA = Math.cos(e.angle);
        const sinA = Math.sin(e.angle);
        transformDirty = true;

        if (defaultThruster) {
          const ts =
            boostThruster && (e.aiState === 'WINDUP' || e.aiState === 'ACTION')
              ? boostThruster
              : defaultThruster;
          ctx.setTransform(cosA * ws, sinA * ws, -sinA * ws, cosA * ws, tx, ty);
          ctx.drawImage(ts.canvas, -ts.originX, -ts.originY, ts.logicalW, ts.logicalH);
        }

        if (pair) {
          // Sprite orientation: e.angle + Math.PI / 2 -> cos = -sinA, sin = cosA
          ctx.setTransform(-sinA * ws, cosA * ws, -cosA * ws, -sinA * ws, tx, ty);
          ctx.drawImage(
            isFlashing ? pair.flash : pair.normal,
            -halfDraw,
            -halfDraw,
            drawSize,
            drawSize
          );

          if (hasHpBar && e.hp < e.maxHp) {
            hpBarScratch.push(e);
          }
        } else {
          ctx.setTransform(cosA * ws, sinA * ws, -sinA * ws, cosA * ws, tx, ty);
          ctx.fillStyle = isFlashing ? PALETTE.ivory : '#241E16';
          ctx.strokeStyle =
            enemyType === 'STRIKER' || enemyType === 'LANCER'
              ? PALETTE.coral
              : enemyType === 'WRAITH'
                ? PALETTE.violet
                : enemyType === 'PRISM'
                  ? PALETTE.cyanBright
                  : enemyType === 'SPLITTER'
                    ? PALETTE.teal
                    : PALETTE.brass;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    if (smoothingDisabled) {
      ctx.imageSmoothingEnabled = true;
    }
    if (transformDirty) {
      ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
    }

    // Batched charging telegraph rings (single world transform, no per-enemy state flips)
    if (chargeScratch.length > 0) {
      ctx.lineWidth = 2.2;
      for (let i = 0; i < chargeScratch.length; i++) {
        const e = chargeScratch[i];
        const shake = Math.sin(this.ambientTime * 68 + e.id * 17) * 1.75;
        const chargeRatio = Math.max(0, Math.min(1, 1 - e.aiTimer / 0.8));
        ctx.strokeStyle =
          e.type === 'PRISM'
            ? getAlphaRgba('122, 228, 255', 0.48 + chargeRatio * 0.5)
            : getAlphaRgba('255, 123, 102', 0.45 + chargeRatio * 0.5);
        ctx.beginPath();
        ctx.arc(e.x + shake, e.y + shake, e.radius + 10 - chargeRatio * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Batched enemy HP bars (single world transform; backgrounds first, then fills)
    if (hpBarScratch.length > 0) {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.72)';
      for (let i = 0; i < hpBarScratch.length; i++) {
        const e = hpBarScratch[i];
        const shake =
          e.aiState === 'WINDUP' ? Math.sin(this.ambientTime * 68 + e.id * 17) * 1.75 : 0;
        const bw = e.radius * 1.4;
        ctx.fillRect(e.x + shake - bw * 0.5, e.y + shake - e.radius - 9, bw, 3.5);
      }
      for (let i = 0; i < hpBarScratch.length; i++) {
        const e = hpBarScratch[i];
        const shake =
          e.aiState === 'WINDUP' ? Math.sin(this.ambientTime * 68 + e.id * 17) * 1.75 : 0;
        const hpRatio = Math.max(0, e.hp / e.maxHp);
        const bw = e.radius * 1.4;
        ctx.fillStyle =
          e.type === 'SPLITTER'
            ? PALETTE.teal
            : e.type === 'PRISM'
              ? PALETTE.cyanBright
              : e.type === 'AEGIS'
                ? PALETTE.coralBright
                : PALETTE.brass;
        ctx.fillRect(e.x + shake - bw * 0.5, e.y + shake - e.radius - 9, bw * hpRatio, 3.5);
      }
    }
  }

  private drawEnemyThrusterPlume(
    ctx: CanvasRenderingContext2D,
    nozzleX: number,
    nozzleY: number,
    length: number,
    halfWidth: number,
    outerColor: string,
    coreColor: string,
    glowColor: string,
    glowAlpha: number
  ): void {
    const haloR = length * 0.85;
    const glowSprite = this.getGlowSprite(glowColor, haloR);
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * glowAlpha;
    ctx.drawImage(
      glowSprite,
      nozzleX - length * 0.25 - haloR,
      nozzleY - haloR,
      haloR * 2,
      haloR * 2
    );
    ctx.globalAlpha = prevAlpha;

    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.moveTo(nozzleX, nozzleY - halfWidth);
    ctx.lineTo(nozzleX - length, nozzleY);
    ctx.lineTo(nozzleX, nozzleY + halfWidth);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(nozzleX, nozzleY - halfWidth * 0.45);
    ctx.lineTo(nozzleX - length * 0.56, nozzleY);
    ctx.lineTo(nozzleX, nozzleY + halfWidth * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  private renderEnemyThrustersHigh(
    ctx: CanvasRenderingContext2D,
    e: Enemy,
    drawSize: number
  ): void {
    const speedMag = Math.hypot(e.vx, e.vy);
    const flicker = 0.82 + 0.18 * Math.sin(this.ambientTime * 48 + e.id * 3.7);
    const boost =
      (e.type === 'STRIKER' || e.type === 'LANCER') && e.aiState === 'ACTION'
        ? 1.95
        : (e.type === 'STRIKER' || e.type === 'LANCER') && e.aiState === 'WINDUP'
          ? 1.35
          : Math.min(1.25, 0.7 + speedMag / 220);

    if (e.type === 'STRIKER') {
      const nozzleX = -drawSize * 0.34;
      const mainLen = (15 * boost) * flicker;
      this.drawEnemyThrusterPlume(ctx, nozzleX, 0, mainLen, 4.6, PALETTE.coral, PALETTE.ivory, PALETTE.coral, 0.42);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 4, -drawSize * 0.17, mainLen * 0.55, 2.4, PALETTE.coralBright, PALETTE.ivory, PALETTE.coralBright, 0.28);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 4, drawSize * 0.17, mainLen * 0.55, 2.4, PALETTE.coralBright, PALETTE.ivory, PALETTE.coralBright, 0.28);
    } else if (e.type === 'LANCER') {
      const nozzleX = -drawSize * 0.35;
      const mainLen = (14.5 * boost) * flicker;
      const offsetY = drawSize * 0.12;
      this.drawEnemyThrusterPlume(ctx, nozzleX, -offsetY, mainLen, 3.6, PALETTE.coralBright, PALETTE.ivory, PALETTE.violet, 0.4);
      this.drawEnemyThrusterPlume(ctx, nozzleX, offsetY, mainLen, 3.6, PALETTE.coralBright, PALETTE.ivory, PALETTE.violet, 0.4);
    } else if (e.type === 'BASTION') {
      const nozzleX = -drawSize * 0.35;
      const len = (14 * boost) * (0.9 + 0.1 * Math.sin(this.ambientTime * 26 + e.id));
      const offsetY = drawSize * 0.16;
      this.drawEnemyThrusterPlume(ctx, nozzleX, -offsetY, len, 4.8, PALETTE.brass, PALETTE.ivory, PALETTE.brass, 0.38);
      this.drawEnemyThrusterPlume(ctx, nozzleX, offsetY, len, 4.8, PALETTE.brass, PALETTE.ivory, PALETTE.brass, 0.38);

      const ringPulse = (this.ambientTime * 1.8 + e.id * 0.3) % 1;
      ctx.strokeStyle = getAlphaRgba('232, 184, 75', (1 - ringPulse) * 0.35);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(nozzleX - 4 - ringPulse * 10, 0, 2.2, offsetY * (0.8 + ringPulse * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.type === 'AEGIS') {
      const nozzleX = -drawSize * 0.36;
      const len = (15 * boost) * (0.9 + 0.1 * Math.sin(this.ambientTime * 26 + e.id));
      const offsetY = drawSize * 0.15;
      this.drawEnemyThrusterPlume(ctx, nozzleX, -offsetY, len, 4.8, PALETTE.coralBright, PALETTE.ivory, PALETTE.brass, 0.4);
      this.drawEnemyThrusterPlume(ctx, nozzleX, offsetY, len, 4.8, PALETTE.coralBright, PALETTE.ivory, PALETTE.brass, 0.4);

      const ringPulse = (this.ambientTime * 1.9 + e.id * 0.3) % 1;
      ctx.strokeStyle = getAlphaRgba('255, 123, 102', (1 - ringPulse) * 0.35);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(nozzleX - 4 - ringPulse * 10, 0, 2.2, offsetY * (0.8 + ringPulse * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.type === 'SPLITTER') {
      const nozzleX = -drawSize * 0.34;
      const len = (12.5 * boost) * flicker;
      this.drawEnemyThrusterPlume(ctx, nozzleX, 0, len * 1.1, 3.6, PALETTE.teal, PALETTE.ivory, PALETTE.teal, 0.4);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 3, -drawSize * 0.18, len * 0.75, 2.5, PALETTE.teal, PALETTE.ivory, PALETTE.teal, 0.3);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 3, drawSize * 0.18, len * 0.75, 2.5, PALETTE.teal, PALETTE.ivory, PALETTE.teal, 0.3);
    } else if (e.type === 'PRISM') {
      const nozzleX = -drawSize * 0.34;
      const len = (13 * boost) * flicker;
      this.drawEnemyThrusterPlume(ctx, nozzleX, 0, len * 1.1, 3.6, PALETTE.cyanBright, PALETTE.ivory, PALETTE.cyanBright, 0.42);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 4, -drawSize * 0.2, len * 0.75, 2.5, PALETTE.cyanBright, PALETTE.ivory, PALETTE.cyanBright, 0.32);
      this.drawEnemyThrusterPlume(ctx, nozzleX + 4, drawSize * 0.2, len * 0.75, 2.5, PALETTE.cyanBright, PALETTE.ivory, PALETTE.cyanBright, 0.32);
    } else if (e.type === 'WRAITH') {
      const nozzleX = -drawSize * 0.33;
      const len = (13.5 * boost) * flicker;
      const offsetY = drawSize * 0.14;
      this.drawEnemyThrusterPlume(ctx, nozzleX, -offsetY, len, 3.2, PALETTE.violet, PALETTE.ivory, PALETTE.violet, 0.42);
      this.drawEnemyThrusterPlume(ctx, nozzleX, offsetY, len, 3.2, PALETTE.violet, PALETTE.ivory, PALETTE.violet, 0.42);
    } else {
      const nozzleX = -drawSize * 0.33;
      const len = (e.type === 'MINI_SCOUT' ? 8.5 : 12) * boost * flicker;
      const halfW = e.type === 'MINI_SCOUT' ? 2.2 : 3.1;
      const offsetY = drawSize * 0.13;
      this.drawEnemyThrusterPlume(ctx, nozzleX, -offsetY, len, halfW, PALETTE.brass, PALETTE.ivory, PALETTE.brass, 0.34);
      this.drawEnemyThrusterPlume(ctx, nozzleX, offsetY, len, halfW, PALETTE.brass, PALETTE.ivory, PALETTE.brass, 0.34);
    }
  }

  private renderEnemyThrusters(
    ctx: CanvasRenderingContext2D,
    e: Enemy,
    drawSize: number
  ): void {
    ctx.rotate(e.angle);
    if (this.effectiveQuality === 'high') {
      this.renderEnemyThrustersHigh(ctx, e, drawSize);
    } else {
      const boostVar: 0 | 1 =
        (e.type === 'STRIKER' || e.type === 'LANCER') &&
        (e.aiState === 'WINDUP' || e.aiState === 'ACTION')
          ? 1
          : 0;
      const ts = this.getEnemyThrusterSprite(e.type, boostVar, this.effectiveQuality);
      ctx.drawImage(ts.canvas, -ts.originX, -ts.originY, ts.logicalW, ts.logicalH);
    }
    ctx.rotate(-e.angle);
  }

  private createRotatedSheet(
    frames: number,
    logicalSize: number,
    texScale: number,
    drawFrame: (sctx: CanvasRenderingContext2D) => void
  ): RotatedSpriteSheet {
    const cellPx = Math.max(4, Math.ceil(logicalSize * texScale));
    const canvas = document.createElement('canvas');
    canvas.width = cellPx * frames;
    canvas.height = cellPx;
    const sctx = canvas.getContext('2d');
    if (sctx) {
      const half = logicalSize * 0.5;
      const stepAngle = (Math.PI * 2) / frames;
      for (let f = 0; f < frames; f++) {
        sctx.save();
        sctx.translate(f * cellPx, 0);
        sctx.scale(texScale, texScale);
        sctx.translate(half, half);
        sctx.rotate(f * stepAngle);
        drawFrame(sctx);
        sctx.restore();
      }
    }
    return { canvas, frames, cellPx, logicalSize, half: logicalSize * 0.5 };
  }

  private ensureStarDotSprite(): HTMLCanvasElement {
    if (this.starDotSprite) return this.starDotSprite;
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const sctx = canvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
      grad.addColorStop(0, PALETTE.ivory);
      grad.addColorStop(0.55, 'rgba(244, 240, 230, 0.85)');
      grad.addColorStop(1, 'rgba(244, 240, 230, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(8, 8, 7.5, 0, Math.PI * 2);
      sctx.fill();
    }
    this.starDotSprite = canvas;
    return canvas;
  }

  private ensureEnemyOrbRingSprite(): HTMLCanvasElement {
    if (this.enemyOrbRingSprite) return this.enemyOrbRingSprite;
    const texScale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = 48 * texScale;
    canvas.height = 48 * texScale;
    const rctx = canvas.getContext('2d');
    if (rctx) {
      rctx.scale(texScale, texScale);
      rctx.strokeStyle = 'rgba(255, 196, 178, 0.72)';
      rctx.lineWidth = 1.6;
      rctx.beginPath();
      rctx.arc(24, 24, 19.2, 0, Math.PI * 2);
      rctx.stroke();
    }
    this.enemyOrbRingSprite = canvas;
    return canvas;
  }

  private getPlayerBulletSheet(color: string, isLow: boolean): RotatedSpriteSheet {
    const key = `${color}_${isLow ? 1 : 0}`;
    const existing = this.playerBulletSheetCache.get(key);
    if (existing) return existing;

    const sheet = this.createRotatedSheet(32, 24, isLow ? 1.5 : 2, (bctx) => {
      if (isLow) {
        bctx.fillStyle = color;
        bctx.fillRect(-5, -2, 11, 4);
        bctx.fillStyle = PALETTE.ivory;
        bctx.fillRect(-2, -1, 7, 2);
      } else {
        bctx.fillStyle = color;
        bctx.beginPath();
        bctx.roundRect(-8, -2.2, 16, 4.4, 2.2);
        bctx.fill();

        bctx.fillStyle = PALETTE.ivory;
        bctx.beginPath();
        bctx.roundRect(-3, -1.2, 9, 2.4, 1.2);
        bctx.fill();
      }
    });
    this.playerBulletSheetCache.set(key, sheet);
    return sheet;
  }

  private getEnemyBulletSprite(
    color: string,
    radius: number
  ): { canvas: HTMLCanvasElement; half: number } {
    const qR = Math.max(2, Math.round(radius * 2) / 2);
    const key = `${color}_${qR}`;
    const existing = this.enemyBulletSpriteCache.get(key);
    if (existing) return existing;

    const half = qR + 2;
    const size = half * 2;
    const texScale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(size * texScale);
    canvas.height = Math.ceil(size * texScale);
    const bctx = canvas.getContext('2d');
    if (bctx) {
      bctx.scale(texScale, texScale);
      bctx.fillStyle = color;
      bctx.beginPath();
      bctx.arc(half, half, qR, 0, Math.PI * 2);
      bctx.fill();

      bctx.fillStyle = PALETTE.ivory;
      bctx.beginPath();
      bctx.arc(half, half, qR * 0.45, 0, Math.PI * 2);
      bctx.fill();
    }
    const entry = { canvas, half };
    this.enemyBulletSpriteCache.set(key, entry);
    return entry;
  }

  private ensureOverdriveSparkSheet(): RotatedSpriteSheet {
    if (this.overdriveSparkSheet) return this.overdriveSparkSheet;
    this.overdriveSparkSheet = this.createRotatedSheet(16, 20, 2, (sctx) => {
      sctx.fillStyle = PALETTE.brass;
      sctx.beginPath();
      sctx.moveTo(0, -6);
      sctx.lineTo(4.5, 0);
      sctx.lineTo(0, 6);
      sctx.lineTo(-4.5, 0);
      sctx.closePath();
      sctx.fill();
    });
    return this.overdriveSparkSheet;
  }

  private ensureRepairSparkSprites(): { ring: HTMLCanvasElement; cross: HTMLCanvasElement } {
    if (!this.repairRingSprite) {
      const texScale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = 26 * texScale;
      canvas.height = 26 * texScale;
      const rctx = canvas.getContext('2d');
      if (rctx) {
        rctx.scale(texScale, texScale);
        rctx.translate(13, 13);
        rctx.strokeStyle = PALETTE.brass;
        rctx.lineWidth = 1.6;
        rctx.fillStyle = '#0D263B';
        rctx.beginPath();
        rctx.moveTo(0, -10.5);
        rctx.lineTo(10.5, 0);
        rctx.lineTo(0, 10.5);
        rctx.lineTo(-10.5, 0);
        rctx.closePath();
        rctx.fill();
        rctx.stroke();
      }
      this.repairRingSprite = canvas;
    }
    if (!this.repairCrossSprite) {
      const texScale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = 14 * texScale;
      canvas.height = 14 * texScale;
      const cctx = canvas.getContext('2d');
      if (cctx) {
        cctx.scale(texScale, texScale);
        cctx.translate(7, 7);
        cctx.fillStyle = '#7AE4FF';
        cctx.fillRect(-5.2, -1.7, 10.4, 3.4);
        cctx.fillRect(-1.7, -5.2, 3.4, 10.4);
        cctx.fillStyle = '#E8FCFF';
        cctx.fillRect(-3.6, -0.9, 7.2, 1.8);
        cctx.fillRect(-0.9, -3.6, 1.8, 7.2);
      }
      this.repairCrossSprite = canvas;
    }
    return { ring: this.repairRingSprite, cross: this.repairCrossSprite };
  }

  private getParticleCircleSprite(color: string): HTMLCanvasElement {
    const existing = this.particleCircleCache.get(color);
    if (existing) return existing;
    const canvas = document.createElement('canvas');
    canvas.width = 28;
    canvas.height = 28;
    const pctx = canvas.getContext('2d');
    if (pctx) {
      pctx.fillStyle = color;
      pctx.beginPath();
      pctx.arc(14, 14, 10, 0, Math.PI * 2);
      pctx.fill();
    }
    this.particleCircleCache.set(color, canvas);
    return canvas;
  }

  private getParticleStarSheet(color: string): RotatedSpriteSheet {
    const existing = this.particleStarSheetCache.get(color);
    if (existing) return existing;
    const sheet = this.createRotatedSheet(16, 28, 1.5, (pctx) => {
      pctx.fillStyle = color;
      const r = 12;
      const inner = r * 0.28;
      pctx.beginPath();
      pctx.moveTo(0, -r);
      pctx.lineTo(inner, -inner);
      pctx.lineTo(r, 0);
      pctx.lineTo(inner, inner);
      pctx.lineTo(0, r);
      pctx.lineTo(-inner, inner);
      pctx.lineTo(-r, 0);
      pctx.lineTo(-inner, -inner);
      pctx.closePath();
      pctx.fill();
    });
    this.particleStarSheetCache.set(color, sheet);
    return sheet;
  }

  private getParticleShardSheet(color: string): RotatedSpriteSheet {
    const existing = this.particleShardSheetCache.get(color);
    if (existing) return existing;
    const sheet = this.createRotatedSheet(16, 32, 1.5, (pctx) => {
      pctx.fillStyle = color;
      pctx.strokeStyle = PALETTE.ivory;
      pctx.lineWidth = 1.6;
      const r = 10;
      pctx.beginPath();
      pctx.moveTo(r * 1.2, 0);
      pctx.lineTo(-r * 0.7, -r * 0.65);
      pctx.lineTo(-r * 0.4, r * 0.75);
      pctx.closePath();
      pctx.fill();
      pctx.stroke();
    });
    this.particleShardSheetCache.set(color, sheet);
    return sheet;
  }

  private getParticleArcSheet(color: string): RotatedSpriteSheet {
    const existing = this.particleArcSheetCache.get(color);
    if (existing) return existing;
    const sheet = this.createRotatedSheet(16, 36, 1.5, (pctx) => {
      pctx.strokeStyle = color;
      pctx.lineWidth = 2.4;
      pctx.lineCap = 'round';
      pctx.beginPath();
      pctx.arc(0, 0, 14, -0.55, 0.55);
      pctx.stroke();
    });
    this.particleArcSheetCache.set(color, sheet);
    return sheet;
  }

  private getShockwaveSprite(color: string, astrolabe: boolean): ShockwaveSpriteEntry {
    const key = `${color}_${astrolabe ? 1 : 0}`;
    const existing = this.shockwaveSpriteCache.get(key);
    if (existing) return existing;

    const size = 160;
    const half = 80;
    const ringR = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const sctx = canvas.getContext('2d');
    if (sctx) {
      sctx.translate(half, half);
      sctx.strokeStyle = color;
      sctx.lineWidth = 2.8;
      sctx.beginPath();
      sctx.arc(0, 0, ringR, 0, Math.PI * 2);
      sctx.stroke();

      if (astrolabe) {
        sctx.lineWidth = 1.6;
        const innerRingR = ringR * 0.72;
        const segCount = 24;
        const arcSpan = (Math.PI * 2) / segCount;
        sctx.beginPath();
        for (let s = 0; s < segCount; s++) {
          const a0 = s * arcSpan;
          sctx.moveTo(Math.cos(a0) * innerRingR, Math.sin(a0) * innerRingR);
          sctx.arc(0, 0, innerRingR, a0, a0 + arcSpan * 0.42);
        }
        for (let t = 0; t < 8; t++) {
          const a = (t * Math.PI * 2) / 8;
          const inner = t % 2 === 0 ? ringR * 0.82 : ringR * 0.9;
          const outer = t % 2 === 0 ? ringR * 1.12 : ringR * 1.05;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          sctx.moveTo(ca * inner, sa * inner);
          sctx.lineTo(ca * outer, sa * outer);
        }
        sctx.stroke();
      }
    }

    const entry: ShockwaveSpriteEntry = { canvas, size, half };
    this.shockwaveSpriteCache.set(key, entry);
    return entry;
  }

  private getOffscreenIndicatorSprite(accent: string, hasDoubleChevron: boolean): HTMLCanvasElement {
    const key = `${accent}_${hasDoubleChevron ? 1 : 0}`;
    const existing = this.offscreenIndicatorCache.get(key);
    if (existing) return existing;

    const texScale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = 44 * texScale;
    canvas.height = 44 * texScale;
    const ictx = canvas.getContext('2d');
    if (ictx) {
      ictx.scale(texScale, texScale);
      ictx.translate(22, 22);

      ictx.strokeStyle = accent;
      ictx.lineWidth = 1.35;
      ictx.beginPath();
      ictx.arc(-2, 0, 12.5, -0.78, 0.78);
      ictx.stroke();

      ictx.fillStyle = accent;
      ictx.strokeStyle = PALETTE.ivory;
      ictx.lineWidth = 1.1;
      ictx.beginPath();
      ictx.moveTo(10.5, 0);
      ictx.lineTo(-2.5, -6.5);
      ictx.lineTo(0.8, 0);
      ictx.lineTo(-2.5, 6.5);
      ictx.closePath();
      ictx.fill();
      ictx.stroke();

      if (hasDoubleChevron) {
        ictx.strokeStyle = accent;
        ictx.lineWidth = 1.5;
        ictx.beginPath();
        ictx.moveTo(-4.5, -5);
        ictx.lineTo(-0.5, 0);
        ictx.lineTo(-4.5, 5);
        ictx.stroke();
      }

      ictx.fillStyle = PALETTE.ivory;
      ictx.beginPath();
      ictx.arc(-6.5, 0, 2.0, 0, Math.PI * 2);
      ictx.fill();
    }
    this.offscreenIndicatorCache.set(key, canvas);
    return canvas;
  }

  private warmCombatSpriteCaches(): void {
    this.ensureStarDotSprite();
    this.ensureEnemyOrbRingSprite();
    this.ensureOverdriveSparkSheet();
    this.ensureRepairSparkSprites();
    const isLow = this.effectiveQuality === 'low';
    this.getPlayerBulletSheet(PALETTE.brass, isLow);
    this.getPlayerBulletSheet(PALETTE.coralBright, isLow);
    this.getEnemyBulletSprite(PALETTE.coralBright, 5);
    this.getEnemyBulletSprite(PALETTE.coralBright, 14);
    this.getEnemyBulletSprite(PALETTE.brass, 6);
    this.getEnemyBulletSprite('#E888FF', 6.5);
    this.getEnemyBulletSprite(PALETTE.cyanBright, 5);
    const fxColors = [
      PALETTE.brass,
      PALETTE.coral,
      PALETTE.coralBright,
      PALETTE.teal,
      PALETTE.violet,
      PALETTE.cyanBright,
      PALETTE.ivory,
      '#7AE4FF',
      '#E888FF',
    ];
    for (let i = 0; i < fxColors.length; i++) {
      const c = fxColors[i];
      this.getParticleCircleSprite(c);
      this.getParticleShardSheet(c);
      this.getParticleStarSheet(c);
      this.getParticleArcSheet(c);
      this.getShockwaveSprite(c, false);
      this.getShockwaveSprite(c, true);
    }
    this.getParticleCircleSprite(PALETTE.smokeDark);
    this.getParticleCircleSprite(PALETTE.smokeLight);
    this.getOffscreenIndicatorSprite(PALETTE.brass, false);
    this.getOffscreenIndicatorSprite(PALETTE.brass, true);
    this.getOffscreenIndicatorSprite(PALETTE.coralBright, true);
    this.getOffscreenIndicatorSprite(PALETTE.teal, false);
    this.getOffscreenIndicatorSprite(PALETTE.violet, false);
    this.getOffscreenIndicatorSprite(PALETTE.cyanBright, false);
    const commonScores = [
      '+10', '+15', '+20', '+25', '+30', '+35', '+40', '+45', '+50', '+60',
      '+75', '+80', '+90', '+100', '+120', '+150', '+180', '+200', '+250', '+300',
    ];
    for (let i = 0; i < commonScores.length; i++) {
      this.getFloatingTextSprite(commonScores[i], PALETTE.brass);
      this.getFloatingTextSprite(commonScores[i], PALETTE.ivory);
    }
    this.getFloatingTextSprite('+1 ESCUDO', '#7AE4FF');
    this.getFloatingTextSprite('+1 CASCO', '#7AE4FF');
    this.getFloatingTextSprite('+1 HULL', '#7AE4FF');
    this.getFloatingTextSprite('+150 ESCUDO', '#7AE4FF');
    this.getFloatingTextSprite('+150 SHIELD', '#7AE4FF');
    // Pre-warm repair aura glow sprites so first repair never triggers lazy gradient creation/upload
    this.warmTextureToGpu(this.getGlowSprite('#7AE4FF', 36));
    this.warmTextureToGpu(this.getGlowSprite('#9CF2FF', 16));
    this.warmTextureToGpu(this.getShockwaveSprite('#5CE1FF', true).canvas);
    this.warmTextureToGpu(this.getShockwaveSprite('#5CE1FF', false).canvas);
    // Upload loaded ship/enemy sprites to GPU via hidden 1x1 canvas
    const spriteKeys = Object.keys(this.sprites) as Array<keyof typeof SPRITE_URLS>;
    for (let i = 0; i < spriteKeys.length; i++) {
      const pair = this.sprites[spriteKeys[i]];
      if (pair) {
        this.warmTextureToGpu(pair.normal);
        this.warmTextureToGpu(pair.flash);
      }
    }
    const activeCustom = this.customShipSprites.get(this.activeShipId);
    if (activeCustom) {
      this.warmTextureToGpu(activeCustom.normal);
      this.warmTextureToGpu(activeCustom.flash);
    }
  }

  private renderBullets(ctx: CanvasRenderingContext2D): void {
    const cullMinX = this.viewMinX - 40;
    const cullMaxX = this.viewMaxX + 40;
    const cullMinY = this.viewMinY - 40;
    const cullMaxY = this.viewMaxY + 40;
    const isLow = this.effectiveQuality === 'low';
    const isMedium = this.effectiveQuality === 'medium';

    const denseCommon =
      this.wave % 5 !== 0 && (this.enemies.length >= 20 || this.bullets.length >= 30);

    // Pass 1: Medium quality halo pass for large enemy orbs (skipped during dense common waves)
    if (isMedium && !denseCommon) {
      const orbHalo = this.getGlowSprite(PALETTE.coralBright, 24);
      ctx.globalAlpha = 0.34;
      for (let i = 0; i < this.bullets.length; i++) {
        const b = this.bullets[i];
        if (b.fromPlayer || b.radius < 10) continue;
        if (b.x < cullMinX || b.x > cullMaxX || b.y < cullMinY || b.y > cullMaxY) {
          continue;
        }
        const pulse = 1 + Math.sin(this.ambientTime * 11 + b.x * 0.04) * 0.09;
        const glowRadius = b.radius * 2 * pulse;
        ctx.drawImage(orbHalo, b.x - glowRadius, b.y - glowRadius, glowRadius * 2, glowRadius * 2);
      }
      ctx.globalAlpha = 1;
    }

    // Pass 2: Enemy bullets (axis-aligned, zero setTransform toggles, cached orb & heavy-ring sprites)
    const orbRingSprite = this.ensureEnemyOrbRingSprite();
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      if (b.fromPlayer) continue;
      if (b.x < cullMinX || b.x > cullMaxX || b.y < cullMinY || b.y > cullMaxY) {
        continue;
      }
      const orb = this.getEnemyBulletSprite(b.color, b.radius);
      ctx.drawImage(orb.canvas, b.x - orb.half, b.y - orb.half, orb.half * 2, orb.half * 2);

      if (b.radius >= 10) {
        const ringPulse = 1 + Math.sin(this.ambientTime * 11 + b.x * 0.04) * 0.09;
        const ringHalf = (b.radius + 3.2) * ringPulse * (24 / 19.2);
        ctx.drawImage(orbRingSprite, b.x - ringHalf, b.y - ringHalf, ringHalf * 2, ringHalf * 2);
      }
    }

    // Pass 3: Player bullets (pre-rotated 32-angle sprite sheet -> ZERO setTransform calls)
    const angleToFrame32 = 32 / (Math.PI * 2);
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      if (!b.fromPlayer) continue;
      if (b.x < cullMinX || b.x > cullMaxX || b.y < cullMinY || b.y > cullMaxY) {
        continue;
      }
      const sheet = this.getPlayerBulletSheet(b.color, isLow);
      const frame = Math.round(Math.atan2(b.vy, b.vx) * angleToFrame32) & 31;
      ctx.drawImage(
        sheet.canvas,
        frame * sheet.cellPx,
        0,
        sheet.cellPx,
        sheet.cellPx,
        b.x - sheet.half,
        b.y - sheet.half,
        sheet.logicalSize,
        sheet.logicalSize
      );
    }
  }

  private renderSparks(ctx: CanvasRenderingContext2D): void {
    const ws = this.renderWs;
    const wtX = this.renderWtX;
    const wtY = this.renderWtY;
    const cullMinX = this.viewMinX - 40;
    const cullMaxX = this.viewMaxX + 40;
    const cullMinY = this.viewMinY - 40;
    const cullMaxY = this.viewMaxY + 40;
    const repairCos = Math.cos(this.ambientTime * 2.4);
    const repairSin = Math.sin(this.ambientTime * 2.4);
    const odSheet = this.ensureOverdriveSparkSheet();
    const odFrame = Math.round((this.ambientTime * 4) * (16 / (Math.PI * 2))) & 15;
    const odSrcX = odFrame * odSheet.cellPx;
    const isLow = this.effectiveQuality === 'low';
    const isHigh = this.effectiveQuality === 'high';
    const denseCommon =
      this.wave % 5 !== 0 && (this.enemies.length >= 20 || this.sparks.length >= 20);
    const repairGlow = !isLow && !denseCommon ? this.getGlowSprite('#7AE4FF', 20) : null;
    const repairSprites = this.ensureRepairSparkSprites();
    let transformDirty = false;

    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (s.x < cullMinX || s.x > cullMaxX || s.y < cullMinY || s.y > cullMaxY) {
        continue;
      }
      const alpha = s.life < 1.5 ? Math.max(0.2, s.life / 1.5) : 1;

      if (s.kind === 'repair') {
        if (transformDirty) {
          ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
          transformDirty = false;
        }
        if (repairGlow) {
          const pulse = 1 + Math.sin(this.ambientTime * 7 + s.x * 0.05) * 0.14;
          const glowR = 17 * pulse;
          ctx.globalAlpha = alpha * (isHigh ? 0.72 : 0.48);
          ctx.drawImage(repairGlow, s.x - glowR, s.y - glowR, glowR * 2, glowR * 2);
        }

        ctx.globalAlpha = alpha;
        ctx.setTransform(
          repairCos * ws,
          repairSin * ws,
          -repairSin * ws,
          repairCos * ws,
          s.x * ws + wtX,
          s.y * ws + wtY
        );
        ctx.drawImage(repairSprites.ring, -13, -13, 26, 26);

        ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
        ctx.drawImage(repairSprites.cross, s.x - 7, s.y - 7, 14, 14);
      } else {
        if (transformDirty) {
          ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
          transformDirty = false;
        }
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          odSheet.canvas,
          odSrcX,
          0,
          odSheet.cellPx,
          odSheet.cellPx,
          s.x - odSheet.half,
          s.y - odSheet.half,
          odSheet.logicalSize,
          odSheet.logicalSize
        );
      }
    }

    if (transformDirty) {
      ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
    }
    ctx.globalAlpha = 1;
  }

  private renderParticlesAndWaves(ctx: CanvasRenderingContext2D): void {
    const ws = this.renderWs;
    const wtX = this.renderWtX;
    const wtY = this.renderWtY;
    const minX = this.viewMinX;
    const maxX = this.viewMaxX;
    const minY = this.viewMinY;
    const maxY = this.viewMaxY;
    const cullMinX = minX - 40;
    const cullMaxX = maxX + 40;
    const cullMinY = minY - 40;
    const cullMaxY = maxY + 40;
    const isLow = this.effectiveQuality === 'low';
    const isHigh = this.effectiveQuality === 'high';
    const angleToFrame16 = 16 / (Math.PI * 2);
    let transformDirty = false;

    // 1. Expanding astrolabe & standard shockwave rings (pre-rendered sprite sheets; zero setLineDash / live arcs)
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      const margin = Math.max(40, s.radius * 1.25 + 4);
      if (s.x + margin < minX || s.x - margin > maxX || s.y + margin < minY || s.y - margin > maxY) {
        continue;
      }
      const alpha = Math.max(0, s.life / s.maxLife);
      const isAstrolabe = s.astrolabe && !isLow;
      const swSprite = this.getShockwaveSprite(s.color, isAstrolabe);
      const halfDraw = Math.max(4, s.radius) * 1.25;
      ctx.globalAlpha = alpha * 0.85;
      if (isAstrolabe && isHigh) {
        const ca = Math.cos(s.rotation);
        const sa = Math.sin(s.rotation);
        ctx.setTransform(ca * ws, sa * ws, -sa * ws, ca * ws, s.x * ws + wtX, s.y * ws + wtY);
        transformDirty = true;
        ctx.drawImage(swSprite.canvas, -halfDraw, -halfDraw, halfDraw * 2, halfDraw * 2);
      } else {
        if (transformDirty) {
          ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
          transformDirty = false;
        }
        ctx.drawImage(swSprite.canvas, s.x - halfDraw, s.y - halfDraw, halfDraw * 2, halfDraw * 2);
      }
    }

    // 2. Pooled particles (single pool scan: render smoke now, collect non-smoke indices for pass 2)
    const scratch = this.particleScratchIndices;
    scratch.length = 0;
    if (transformDirty) {
      ctx.setTransform(ws, 0, 0, ws, wtX, wtY);
    }

    const denseCommon = !isLow && this.wave % 5 !== 0 && this.enemies.length >= 20;
    const scanLimit = Math.min(PARTICLE_POOL_SIZE, this.getMaxActiveParticles());
    for (let i = 0; i < scanLimit; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      if (pt.x < cullMinX || pt.x > cullMaxX || pt.y < cullMinY || pt.y > cullMaxY) {
        continue;
      }
      if (pt.kind === 'smoke') {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        if (denseCommon && alpha < 0.14) continue;
        ctx.globalAlpha = alpha * 0.42;
        const drawR = Math.max(1, pt.size) * 1.4;
        const sprite = this.getParticleCircleSprite(pt.color);
        ctx.drawImage(sprite, pt.x - drawR, pt.y - drawR, drawR * 2, drawR * 2);
      } else {
        scratch.push(i);
      }
    }

    const skipFaint = denseCommon && scratch.length > 28;
    for (let k = 0; k < scratch.length; k++) {
      const pt = this.particles[scratch[k]];
      const alpha = Math.max(0, pt.life / pt.maxLife);
      if (skipFaint && alpha < 0.16) continue;

      if (pt.kind === 'shard') {
        const sheet = this.getParticleShardSheet(pt.color);
        const frame = Math.round(pt.angle * angleToFrame16) & 15;
        const drawR = pt.size * 1.6;
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          sheet.canvas,
          frame * sheet.cellPx,
          0,
          sheet.cellPx,
          sheet.cellPx,
          pt.x - drawR,
          pt.y - drawR,
          drawR * 2,
          drawR * 2
        );
      } else if (pt.kind === 'star') {
        const sheet = this.getParticleStarSheet(pt.color);
        const frame = Math.round(pt.angle * angleToFrame16) & 15;
        const drawR = pt.size * (0.45 + 0.55 * alpha) * (14 / 12);
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          sheet.canvas,
          frame * sheet.cellPx,
          0,
          sheet.cellPx,
          sheet.cellPx,
          pt.x - drawR,
          pt.y - drawR,
          drawR * 2,
          drawR * 2
        );
      } else if (pt.kind === 'arc') {
        const sheet = this.getParticleArcSheet(pt.color);
        const frame = Math.round(pt.angle * angleToFrame16) & 15;
        const drawR = Math.max(2, pt.size) * (18 / 14);
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(
          sheet.canvas,
          frame * sheet.cellPx,
          0,
          sheet.cellPx,
          sheet.cellPx,
          pt.x - drawR,
          pt.y - drawR,
          drawR * 2,
          drawR * 2
        );
      } else {
        ctx.globalAlpha = alpha;
        const r = Math.max(0.6, pt.size * (0.4 + 0.6 * alpha));
        if (r <= (denseCommon ? 6.2 : isHigh ? 4.5 : 5) || isLow) {
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - r, pt.y - r, r * 2, r * 2);
        } else {
          const drawR = r * 1.4;
          const sprite = this.getParticleCircleSprite(pt.color);
          ctx.drawImage(sprite, pt.x - drawR, pt.y - drawR, drawR * 2, drawR * 2);
        }
      }
    }

    ctx.globalAlpha = 1;
  }

  private drawBatchedMuzzleGlow(
    ctx: CanvasRenderingContext2D,
    ex: number,
    ey: number,
    cosA: number,
    sinA: number,
    lx: number,
    ly: number,
    glowColor: string,
    charge: number,
    baseRadius: number
  ): void {
    const mx = ex + cosA * lx - sinA * ly;
    const my = ey + sinA * lx + cosA * ly;
    const glowR = baseRadius * (0.7 + 0.85 * charge);
    const sprite = this.getGlowSprite(glowColor, 20);
    ctx.globalAlpha = 0.35 + 0.6 * charge;
    ctx.drawImage(sprite, mx - glowR, my - glowR, glowR * 2, glowR * 2);
  }

  private renderCombatAdditivePass(ctx: CanvasRenderingContext2D, playerVisible: boolean): void {
    const minX = this.viewMinX;
    const maxX = this.viewMaxX;
    const minY = this.viewMinY;
    const maxY = this.viewMaxY;
    const isLow = this.effectiveQuality === 'low';
    const isHigh = this.effectiveQuality === 'high';

    ctx.save();
    if (isHigh && !this.isLowMemDevice) {
      ctx.globalCompositeOperation = 'lighter';
    }

    const denseCommon =
      !isLow && this.wave % 5 !== 0 && (this.enemies.length >= 20 || this.bullets.length >= 30);

    // 1. Dash trail glows (skipped on low quality; faint nodes culled in dense common waves)
    if (!isLow) {
      const dashGlow = this.getGlowSprite('#3EC1B0', 24);
      for (let i = 0; i < DASH_TRAIL_POOL_SIZE; i++) {
        const node = this.dashTrailPool[i];
        if (!node.active) continue;
        const glowR = node.radius * 1.15;
        if (node.x + glowR < minX || node.x - glowR > maxX || node.y + glowR < minY || node.y - glowR > maxY) {
          continue;
        }
        const alpha = Math.max(0, node.life / node.maxLife);
        if (denseCommon && alpha < 0.14) continue;
        ctx.globalAlpha = alpha * 0.45;
        ctx.drawImage(dashGlow, node.x - glowR, node.y - glowR, glowR * 2, glowR * 2);
      }
    }

    // 2. Large enemy bullet halos (skipped on low quality and dense common waves to reduce overdraw)
    if (!isLow && !denseCommon) {
      const bulletHalo = this.getGlowSprite(PALETTE.coralBright, 28);
      ctx.globalAlpha = 0.58;
      for (let i = 0; i < this.bullets.length; i++) {
        const b = this.bullets[i];
        if (b.fromPlayer || b.radius < 10) continue;
        const margin = b.radius * 2.2 + 6;
        if (b.x + margin < minX || b.x - margin > maxX || b.y + margin < minY || b.y - margin > maxY) {
          continue;
        }
        const pulse = 1 + Math.sin(this.ambientTime * 11 + b.x * 0.04) * 0.09;
        const glowRadius = b.radius * 2 * pulse;
        ctx.drawImage(bulletHalo, b.x - glowRadius, b.y - glowRadius, glowRadius * 2, glowRadius * 2);
      }
    }

    // 3. Boss & Mini-Boss reactor core glows + windup muzzle glows
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.type !== 'MINI_BOSS' && e.type !== 'BOSS') continue;
      const margin = e.radius * 1.85;
      if (e.x + margin < minX || e.x - margin > maxX || e.y + margin < minY || e.y - margin > maxY) {
        continue;
      }
      const bKind: BossKind =
        e.bossKind ?? (e.type === 'BOSS' ? 'DREADNOUGHT' : 'SENTINEL');
      const isMainBoss = isMainBossKind(bKind);
      const bossColor = BOSS_PALETTE_COLOR[bKind];
      const r = e.radius;
      const phase = e.phase ?? 1;
      const isWindup = e.aiState === 'WINDUP';
      const maxWindup = getBossPhaseStep(bKind, phase, e.patternIndex ?? 0).windup;
      const windupCharge = isWindup ? Math.max(0, Math.min(1, 1 - e.aiTimer / maxWindup)) : 0;
      const corePulseFreq = isMainBoss ? (phase >= 3 ? 18 : phase === 2 ? 10 : 6) : 7;
      const corePulse = 1 + (isMainBoss && phase >= 3 ? 0.16 : 0.1) * Math.sin(this.ambientTime * corePulseFreq);
      const coreR = r * (isMainBoss ? 0.23 : 0.22) * corePulse * (1 + windupCharge * 0.22);
      const coreGlowColor = isMainBoss && phase >= 3 ? '#FFFFFF' : bossColor;
      const coreGlowR = coreR * (isWindup ? 2.1 + 1.1 * windupCharge : phase >= 3 ? 2.1 : 1.65);

      ctx.globalAlpha = isWindup ? 0.52 + 0.45 * windupCharge : phase >= 3 ? 0.72 : 0.45;
      const cg = this.getGlowSprite(coreGlowColor, isMainBoss ? 32 : 24);
      ctx.drawImage(cg, e.x - coreGlowR, e.y - coreGlowR, coreGlowR * 2, coreGlowR * 2);

      const cosA = Math.cos(e.angle);
      const sinA = Math.sin(e.angle);
      if (bKind === 'DREADNOUGHT') {
        const aftR = r * (0.28 + (phase >= 3 ? 0.08 : 0.03) * corePulse + windupCharge * 0.14);
        const aftX = e.x - cosA * (r * 0.42);
        const aftY = e.y - sinA * (r * 0.42);
        ctx.globalAlpha = isWindup ? 0.45 + 0.4 * windupCharge : phase >= 3 ? 0.55 : 0.32;
        const mg = this.getGlowSprite('#E888FF', 20);
        ctx.drawImage(mg, aftX - aftR, aftY - aftR, aftR * 2, aftR * 2);
      }

      if (isWindup && (bKind === 'DREADNOUGHT' || bKind === 'SENTINEL')) {
        if (bKind === 'DREADNOUGHT') {
          const bossAtk = this.getBossAttackKind(phase, e.patternIndex ?? 0);
          if (bossAtk === 0 || bossAtk === 3) {
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 1.11, -r * 0.42, PALETTE.coralBright, windupCharge, 13);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 1.11, r * 0.42, PALETTE.coralBright, windupCharge, 13);
          } else if (bossAtk === 1) {
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 1.11, -r * 0.42, PALETTE.coralBright, windupCharge, 13);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 1.11, r * 0.42, PALETTE.coralBright, windupCharge, 13);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, -r * 1.0, -r * 0.72, '#E888FF', windupCharge, 12);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, -r * 1.0, r * 0.72, '#E888FF', windupCharge, 12);
          } else {
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, -r * 1.0, -r * 0.72, PALETTE.coralBright, windupCharge, 14);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, -r * 1.0, r * 0.72, PALETTE.coralBright, windupCharge, 14);
          }
        } else {
          const miniPat = (e.patternIndex ?? 0) % 2;
          if (miniPat === 0) {
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 0.88, -r * 0.44, PALETTE.coralBright, windupCharge, 10);
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 0.88, r * 0.44, PALETTE.coralBright, windupCharge, 10);
          } else {
            this.drawBatchedMuzzleGlow(ctx, e.x, e.y, cosA, sinA, r * 1.0, 0, PALETTE.coralBright, windupCharge, 12);
          }
        }
      }
    }

    // 4. Player repair aura & hull scan-wave (replaces per-frame createLinearGradient)
    if (playerVisible && !this.playerDying && this.repairAnimTimer > 0) {
      const p = this.player;
      const ratio = this.repairAnimTimer / this.repairAnimDuration;
      const progress = 1 - ratio;
      const envelope = Math.min(1, progress * 5) * Math.min(1, ratio * 2.4);
      const auraR = 36 - progress * 8;
      const glowSprite = this.getGlowSprite('#7AE4FF', auraR);
      ctx.globalAlpha = 0.36 * envelope;
      ctx.drawImage(glowSprite, p.x - auraR, p.y - auraR, auraR * 2, auraR * 2);

      const ca = Math.cos(p.angle);
      const sa = Math.sin(p.angle);
      const recoilDist = -p.recoil * 3.5;
      const ws = this.renderWs;
      ctx.setTransform(
        ca * p.scaleX * ws,
        sa * p.scaleX * ws,
        -sa * p.scaleY * ws,
        ca * p.scaleY * ws,
        (p.x + ca * recoilDist) * ws + this.renderWtX,
        (p.y + sa * recoilDist) * ws + this.renderWtY
      );
      const scanX = -22 + progress * 46;
      const sweepSprite = this.getGlowSprite('#9CF2FF', 16);
      ctx.globalAlpha = 0.62 * envelope;
      ctx.drawImage(sweepSprite, scanX - 10, -15, 20, 30);
    }

    ctx.restore();
  }

  private getFloatingTextSprite(text: string, color: string) {
    const key = `${text}|${color}`;
    const existing = this.floatingTextCache.get(key);
    if (existing) return existing;

    if (this.floatingTextCache.size >= 160) {
      const oldestKey = this.floatingTextCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.floatingTextCache.delete(oldestKey);
      }
    }

    const texScale = 2;
    const h = 24;
    const originY = 17;
    const estW = Math.max(28, Math.ceil(text.length * 8.5 + 14));
    const canvas = document.createElement('canvas');
    canvas.width = estW * texScale;
    canvas.height = h * texScale;
    const cctx = canvas.getContext('2d');
    let w = estW;
    if (cctx) {
      cctx.font = '600 13px "JetBrains Mono", monospace';
      const measured = Math.ceil(cctx.measureText(text).width + 12);
      if (measured > estW) {
        w = measured;
        canvas.width = w * texScale;
      }
      cctx.scale(texScale, texScale);
      cctx.font = '600 13px "JetBrains Mono", monospace';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'alphabetic';
      cctx.fillStyle = color;
      cctx.fillText(text, w * 0.5, originY);
    }

    const entry = { canvas, w, h, originX: w * 0.5, originY };
    this.floatingTextCache.set(key, entry);
    return entry;
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    const len = this.floatingTexts.length;
    if (len === 0) return;
    const minX = this.viewMinX - 80;
    const maxX = this.viewMaxX + 80;
    const minY = this.viewMinY - 24;
    const maxY = this.viewMaxY + 24;
    for (let i = 0; i < len; i++) {
      const ft = this.floatingTexts[i];
      if (ft.x < minX || ft.x > maxX || ft.y < minY || ft.y > maxY) continue;
      const alpha = Math.max(0, ft.life / ft.maxLife);
      const sprite = this.getFloatingTextSprite(ft.text, ft.color);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite.canvas, ft.x - sprite.originX, ft.y - sprite.originY, sprite.w, sprite.h);
    }
    ctx.globalAlpha = 1;
  }

  private renderOffscreenIndicators(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const padX = 24;
    const padY = 24;
    const zoom = this.arenaZoom;
    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const dpr = this.dpr;
    const isHigh = this.effectiveQuality === 'high';
    const maxIndicators = this.effectiveQuality === 'low' ? 6 : this.effectiveQuality === 'medium' ? 8 : 12;

    // Collect top maxIndicators offscreen enemies (reusable scratch arrays, zero per-frame alloc)
    const selectedEnemies = this.offscreenSelectedEnemies;
    const selectedScores = this.offscreenSelectedScores;
    selectedEnemies.length = 0;
    selectedScores.length = 0;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const sx = (e.x - halfW) * zoom + halfW;
      const sy = (e.y - halfH) * zoom + halfH;
      if (sx >= 8 && sx <= w - 8 && sy >= 8 && sy <= h - 8) continue;

      const ix = Math.max(padX, Math.min(w - padX, sx));
      const iy = Math.max(padY, Math.min(h - padY, sy));
      const offDist = Math.hypot(sx - ix, sy - iy);
      const isBossEntity = e.type === 'BOSS' || e.type === 'MINI_BOSS';
      const priorityScore = isBossEntity ? offDist - 100000 : offDist;

      if (selectedEnemies.length < maxIndicators) {
        selectedEnemies.push(e);
        selectedScores.push(priorityScore);
      } else {
        let worstIdx = 0;
        let worstScore = selectedScores[0];
        for (let k = 1; k < selectedScores.length; k++) {
          if (selectedScores[k] > worstScore) {
            worstScore = selectedScores[k];
            worstIdx = k;
          }
        }
        if (priorityScore < worstScore) {
          selectedEnemies[worstIdx] = e;
          selectedScores[worstIdx] = priorityScore;
        }
      }
    }

    if (selectedEnemies.length === 0) return;

    let transformDirty = false;
    for (let i = 0; i < selectedEnemies.length; i++) {
      const e = selectedEnemies[i];
      const sx = (e.x - halfW) * zoom + halfW;
      const sy = (e.y - halfH) * zoom + halfH;
      const ix = Math.max(padX, Math.min(w - padX, sx));
      const iy = Math.max(padY, Math.min(h - padY, sy));
      const dx = sx - ix;
      const dy = sy - iy;
      const offDist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      // Proximity 0 (far) -> 1 (about to enter viewport)
      const proximity = Math.max(0, Math.min(1, 1 - offDist / 160));
      const isBossEntity = e.type === 'BOSS' || e.type === 'MINI_BOSS';
      const isStriker = e.type === 'STRIKER' || e.type === 'LANCER' || isBossEntity;
      const isHeavy = e.type === 'BASTION' || e.type === 'AEGIS' || isBossEntity;
      const pulseSpeed = isStriker ? 15 : 9 + proximity * 5;
      const pulse = 0.62 + 0.38 * Math.sin(this.ambientTime * pulseSpeed + e.id * 1.7);

      const accent =
        e.type === 'BOSS'
          ? PALETTE.coralBright
          : e.type === 'MINI_BOSS'
            ? PALETTE.brass
            : e.type === 'STRIKER' || e.type === 'LANCER'
              ? PALETTE.coralBright
              : e.type === 'WRAITH'
                ? PALETTE.violet
                : e.type === 'PRISM'
                  ? PALETTE.cyanBright
                  : e.type === 'SPLITTER'
                    ? PALETTE.teal
                    : PALETTE.brass;

      const scale =
        (e.type === 'BOSS' ? 1.45 : e.type === 'MINI_BOSS' ? 1.28 : isHeavy ? 1.18 : 0.92) +
        proximity * 0.28;
      const alpha = (0.48 + proximity * 0.5) * pulse;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);

      ctx.setTransform(
        ca * scale * dpr,
        sa * scale * dpr,
        -sa * scale * dpr,
        ca * scale * dpr,
        ix * dpr,
        iy * dpr
      );
      transformDirty = true;

      if (isHigh || isBossEntity) {
        const glowAlpha = (isStriker ? 0.22 + proximity * 0.28 : 0.2 + proximity * 0.24) * pulse;
        const glowSprite = this.getGlowSprite(accent, 22);
        ctx.globalAlpha = glowAlpha;
        ctx.drawImage(glowSprite, 4 - 22, -22, 44, 44);
      }

      ctx.globalAlpha = Math.min(1, alpha);
      const indSprite = this.getOffscreenIndicatorSprite(accent, isStriker || isHeavy);
      ctx.drawImage(indSprite, -22, -22, 44, 44);
    }

    if (transformDirty) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  private renderOffscreenPlayerIndicator(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const p = this.player;
    const zoom = this.arenaZoom;
    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const screenPx = (p.x - halfW) * zoom + halfW;
    const screenPy = (p.y - halfH) * zoom + halfH;

    if (screenPx >= 12 && screenPx <= w - 12 && screenPy >= 12 && screenPy <= h - 12) {
      return;
    }

    const lensR = 27;
    const padX = 48;
    const padTop = 76;
    const padBottom = 52;
    const bx = Math.max(padX, Math.min(w - padX, screenPx));
    const by = Math.max(padTop, Math.min(h - padBottom, screenPy));
    const dirAngle = Math.atan2(screenPy - by, screenPx - bx);
    const outDistMeters = Math.max(1, Math.round(Math.hypot(screenPx - bx, screenPy - by) / 8));

    const rimColor =
      this.repairAnimTimer > 0
        ? '#7AE4FF'
        : p.overdriveTimer > 0 || p.hp <= 1
          ? PALETTE.coralBright
          : PALETTE.brass;

    ctx.save();

    // 1. Soft outer lens glow (cached sprite)
    const haloR = lensR * 1.55;
    const haloSprite = this.getGlowSprite(
      p.overdriveTimer > 0 ? PALETTE.coralBright : PALETTE.brass,
      haloR
    );
    ctx.globalAlpha = p.overdriveTimer > 0 ? 0.34 : 0.3;
    ctx.drawImage(haloSprite, bx - haloR, by - haloR, haloR * 2, haloR * 2);
    ctx.globalAlpha = 1;

    // 2. Clipped live miniature viewport showing Solaris & nearby threats/shots
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, lensR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 19, 32, 0.92)';
    ctx.fill();
    ctx.clip();

    // Subtle astrolabe reticle inside mini lens
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, lensR * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Nearby enemies & bullets mapped into local mini-radar view
    const miniScale = 0.22;
    const maxEnemyDotSq = (lensR - 3) * (lensR - 3);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const relX = (e.x - p.x) * miniScale;
      const relY = (e.y - p.y) * miniScale;
      if (relX * relX + relY * relY < maxEnemyDotSq) {
        ctx.fillStyle =
          e.type === 'STRIKER' || e.type === 'LANCER'
            ? PALETTE.coralBright
            : e.type === 'WRAITH'
              ? PALETTE.violet
              : e.type === 'PRISM'
                ? PALETTE.cyanBright
                : PALETTE.brass;
        ctx.beginPath();
        ctx.arc(bx + relX, by + relY, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const maxBulletDotSq = (lensR - 2) * (lensR - 2);
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      const relX = (b.x - p.x) * miniScale;
      const relY = (b.y - p.y) * miniScale;
      if (relX * relX + relY * relY < maxBulletDotSq) {
        ctx.fillStyle = b.fromPlayer ? PALETTE.ivory : PALETTE.coralBright;
        ctx.beginPath();
        ctx.arc(bx + relX, by + relY, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Live miniature Solaris ship rotated to actual heading
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(p.angle);
    ctx.scale(0.55, 0.55);
    const isMoving = p.vx * p.vx + p.vy * p.vy > 1600 || p.dashTimer > 0;
    this.drawShipHull(ctx, p.overdriveTimer > 0, isMoving ? 1.15 : 0.45, false);
    ctx.restore();

    ctx.restore(); // end lens clip

    // 3. Crisp rim border & cardinal degree ticks
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, lensR, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Outward directional chevrons pointing toward ship's true space position (Astervoid style)
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(dirAngle);
    const pulse = 0.72 + 0.28 * Math.sin(this.ambientTime * 8);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let c = 0; c < 2; c++) {
      const tipX = lensR + 7 + c * 6;
      ctx.globalAlpha = pulse * (c === 0 ? 0.95 : 0.62);
      ctx.beginPath();
      ctx.moveTo(tipX - 5, -5.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(tipX - 5, 5.5);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Compact distance readout positioned on the inward side of the lens
    const labelY = by > h * 0.5 ? by - lensR - 10 : by + lensR + 17;
    if (outDistMeters !== this.lastOffscreenDistMeters) {
      this.lastOffscreenDistMeters = outDistMeters;
      this.lastOffscreenDistLabel = `SOLARIS · ${outDistMeters}m`;
    }
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(this.lastOffscreenDistLabel, bx, labelY);

    ctx.restore();
  }

  private renderReticle(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.mouseX, this.mouseY);
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0);
    ctx.lineTo(14, 0);
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.restore();
  }

  private drawTouchStickControl(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    currX: number,
    currY: number,
    accentColor: string,
    maxR: number,
    knobR: number,
    opacity: number
  ): void {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.34)';
    ctx.fillStyle = 'rgba(11, 19, 32, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(originX, originY, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(244, 239, 230, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(originX, originY, maxR * 0.48, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(currX, currY, knobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderTouchSticks(ctx: CanvasRenderingContext2D): void {
    const maxR = this.getStickRadius();
    const knobR = 20 * this.mobileControls.stickScale;
    const opacity = this.mobileControls.opacity;
    const showFixedIdle =
      this.mobileControls.fixedSticks && (this.touchMode || this.isTouchDevice);

    if (this.moveTouch) {
      this.drawTouchStickControl(
        ctx,
        this.moveTouch.originX,
        this.moveTouch.originY,
        this.moveTouch.currX,
        this.moveTouch.currY,
        'rgba(232, 184, 75, 0.72)',
        maxR,
        knobR,
        opacity
      );
    } else if (showFixedIdle) {
      const ox = this.mobileControls.movePos.x * this.width;
      const oy = this.mobileControls.movePos.y * this.height;
      this.drawTouchStickControl(ctx, ox, oy, ox, oy, 'rgba(232, 184, 75, 0.42)', maxR, knobR, opacity);
    }

    if (this.aimTouch) {
      this.drawTouchStickControl(
        ctx,
        this.aimTouch.originX,
        this.aimTouch.originY,
        this.aimTouch.currX,
        this.aimTouch.currY,
        'rgba(232, 93, 74, 0.78)',
        maxR,
        knobR,
        opacity
      );
    } else if (showFixedIdle) {
      const ox = this.mobileControls.aimPos.x * this.width;
      const oy = this.mobileControls.aimPos.y * this.height;
      this.drawTouchStickControl(ctx, ox, oy, ox, oy, 'rgba(232, 93, 74, 0.46)', maxR, knobR, opacity);
    }
  }
}
