import type { RiskId } from './game/risks';
import { CSSProperties, Profiler, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Crosshair,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Move,
  Play,
  Rocket,
  RotateCcw,
  RotateCw,
  Save,
  Settings,
  Smartphone,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { CockpitDamageOverlay } from './components/CockpitDamageOverlay';
import {
  BossHealthBarHud,
  HudActionButtons,
  MobileControlsHud,
  ScoreComboHud,
  ShieldsHullHud,
  UpgradesHud,
  WaveBannerHud,
  WaveOverdriveHud,
} from './components/GameHud';
import { PauseUpgradesList } from './components/PauseUpgradesList';
import { TitleLockup } from './components/TitleLockup';
import { getActiveUpgrades } from './components/upgradeVisuals';
import { LORE_ENTRIES, getLoreText } from './data/lore';

import type { BenchmarkViewState } from './components/BenchmarkModal';

const loadSettingsModal = () =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }));
const loadTutorialModal = () =>
  import('./components/TutorialModal').then((m) => ({ default: m.TutorialModal }));
const loadBenchmarkModal = () =>
  import('./components/BenchmarkModal').then((m) => ({ default: m.BenchmarkModal }));
const loadSaveConfirmModal = () =>
  import('./components/SaveConfirmModal').then((m) => ({ default: m.SaveConfirmModal }));
const loadCountdownOverlay = () =>
  import('./components/CountdownOverlay').then((m) => ({ default: m.CountdownOverlay }));
const loadGameOverSummary = () =>
  import('./components/GameOverSummary').then((m) => ({ default: m.GameOverSummary }));
const loadAchievementToast = () =>
  import('./components/AchievementToast').then((m) => ({ default: m.AchievementToast }));
const loadUpgradeModal = () =>
  import('./components/UpgradeModal').then((m) => ({ default: m.UpgradeModal }));
const loadHangarModal = () =>
  import('./components/HangarModal').then((m) => ({ default: m.HangarModal }));
const loadModesModal = () =>
  import('./components/ModesModal').then((m) => ({ default: m.ModesModal }));
const loadCodexModal = () =>
  import('./components/CodexModal').then((m) => ({ default: m.CodexModal }));

const SettingsModal = lazy(loadSettingsModal);
const TutorialModal = lazy(loadTutorialModal);
const BenchmarkModal = lazy(loadBenchmarkModal);
const SaveConfirmModal = lazy(loadSaveConfirmModal);
const CountdownOverlay = lazy(loadCountdownOverlay);
const GameOverSummary = lazy(loadGameOverSummary);
const AchievementToast = lazy(loadAchievementToast);
const UpgradeModal = lazy(loadUpgradeModal);
const HangarModal = lazy(loadHangarModal);
const ModesModal = lazy(loadModesModal);
const CodexModal = lazy(loadCodexModal);
import { AudioSettings, DEFAULT_AUDIO_SETTINGS, GameAudio } from './game/audio';
import {
  BENCHMARK_DIAGNOSTIC_SCENES,
  BENCHMARK_DIAGNOSTIC_SCENE_SEC,
  BENCHMARK_ISOLATION_SCENE_SEC,
  BENCHMARK_TOTAL_SEC,
  BenchmarkProgress,
  BenchmarkQualityChoice,
  BenchmarkRunReport,
  DiagnosticBenchmarkReport,
  DiagnosticProgress,
  IsolationBenchmarkReport,
  IsolationProgress,
  formatBenchmarkCause,
  getAppVersion,
  getBenchmarkQualities,
  loadBenchmarkHistory,
  saveBenchmarkRunToHistory,
  saveDiagnosticRunToHistory,
  saveIsolationRunToHistory,
} from './game/benchmark';
import { SolarisEngine } from './game/engine';
import { HangarData, loadHangarData } from './game/hangar';
import { SaveSummary, loadSaveSummary } from './game/save';
import {
  AchievementId,
  DEFAULT_GAMEPLAY_SETTINGS,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_KEYBOARD_CONTROL_SETTINGS,
  DEFAULT_MOBILE_CONTROL_SETTINGS,
  HangarUnlockToast,
  ShieldColorId,
  ShipId,
  SkinId,
  ThrusterColorId,
  EffectiveQuality,
  FpsLimit,
  FpsSample,
  GameplaySettings,
  GraphicsQuality,
  GraphicsSettings,
  HudMode,
  HudSnapshot,
  KeyBindingSlot,
  KeyboardControlSettings,
  MobileControlSettings,
  RunSummaryData,
  TouchPoint,
  UpgradeChoice,
  UpgradeId,
  formatBindingPair,
  formatMovementLabel,
} from './game/types';
import { TranslationKey, useI18n } from './i18n';

export type GameplaySettingsPatch = Partial<
  Omit<GameplaySettings, 'mobileControls' | 'keyboardControls' | 'graphics'>
> & {
  mobileControls?: Partial<MobileControlSettings>;
  keyboardControls?: Partial<KeyboardControlSettings>;
  graphics?: Partial<GraphicsSettings>;
};

const GAMEPLAY_SETTINGS_KEY = 'solaris_gameplay_settings_v1';
const TUTORIAL_DISABLED_KEY = 'solaris_tutorial_disabled_v1';

function clampRange(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function sanitizeTouchPoint(raw: unknown, fallback: TouchPoint): TouchPoint {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const p = raw as Partial<TouchPoint>;
  return {
    x: clampRange(p.x, 0.06, 0.94, fallback.x),
    y: clampRange(p.y, 0.18, 0.9, fallback.y),
  };
}

function sanitizeKeySlot(raw: unknown, fallback: KeyBindingSlot): KeyBindingSlot {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const s = raw as Partial<KeyBindingSlot>;
  return {
    primary: typeof s.primary === 'string' ? s.primary : fallback.primary,
    secondary: typeof s.secondary === 'string' ? s.secondary : fallback.secondary,
  };
}

function sanitizeGraphicsQuality(raw: unknown, fallback: GraphicsQuality): GraphicsQuality {
  return raw === 'auto' || raw === 'high' || raw === 'medium' || raw === 'low' ? raw : fallback;
}

function sanitizeFpsLimit(raw: unknown, fallback: FpsLimit): FpsLimit {
  return raw === 0 || raw === 60 || raw === 30 ? raw : fallback;
}

function sanitizeHudMode(raw: unknown, fallback: HudMode): HudMode {
  return raw === 'full' || raw === 'compact' || raw === 'minimal' ? raw : fallback;
}

function prefersReducedMotionDefault(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function cloneDefaultGameplaySettings(): GameplaySettings {
  const sysReducedMotion = prefersReducedMotionDefault();
  return {
    screenShake: sysReducedMotion ? 0.2 : DEFAULT_GAMEPLAY_SETTINGS.screenShake,
    hudScale: DEFAULT_GAMEPLAY_SETTINGS.hudScale,
    hudOpacity: DEFAULT_GAMEPLAY_SETTINGS.hudOpacity,
    hudMode: DEFAULT_GAMEPLAY_SETTINGS.hudMode,
    hudMargin: DEFAULT_GAMEPLAY_SETTINGS.hudMargin,
    offscreenIndicators: DEFAULT_GAMEPLAY_SETTINGS.offscreenIndicators,
    cockpitDamageFx: DEFAULT_GAMEPLAY_SETTINGS.cockpitDamageFx,
    reducedFlashes: sysReducedMotion ? true : DEFAULT_GAMEPLAY_SETTINGS.reducedFlashes,
    highContrastCombat: DEFAULT_GAMEPLAY_SETTINGS.highContrastCombat,
    hapticsEnabled: DEFAULT_GAMEPLAY_SETTINGS.hapticsEnabled,
    visualCaptions: DEFAULT_GAMEPLAY_SETTINGS.visualCaptions,
    mobileControls: {
      movePos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.movePos },
      aimPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.aimPos },
      dashPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.dashPos },
      abilityPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.abilityPos },
      stickScale: DEFAULT_MOBILE_CONTROL_SETTINGS.stickScale,
      dashScale: DEFAULT_MOBILE_CONTROL_SETTINGS.dashScale,
      fixedSticks: DEFAULT_MOBILE_CONTROL_SETTINGS.fixedSticks,
      opacity: DEFAULT_MOBILE_CONTROL_SETTINGS.opacity,
    },
    keyboardControls: {
      moveUp: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveUp },
      moveDown: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveDown },
      moveLeft: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveLeft },
      moveRight: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveRight },
      shoot: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.shoot },
      dash: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.dash },
      ability: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.ability },
      pause: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.pause },
      mute: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.mute },
    },
    graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
  };
}

function loadTutorialDisabled(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_DISABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadGameplaySettings(): GameplaySettings {
  const defaults = cloneDefaultGameplaySettings();
  try {
    const raw = localStorage.getItem(GAMEPLAY_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameplaySettings> & {
      mobileControls?: Partial<MobileControlSettings>;
      keyboardControls?: Partial<KeyboardControlSettings>;
      graphics?: Partial<GraphicsSettings>;
    };
    const rawMobile = parsed.mobileControls;
    const rawKb = parsed.keyboardControls;
    const rawGraphics = parsed.graphics;

    return {
      screenShake: clampRange(parsed.screenShake, 0, 1, defaults.screenShake),
      hudScale: clampRange(parsed.hudScale, 0.7, 1.5, defaults.hudScale),
      hudOpacity: clampRange(parsed.hudOpacity, 0.4, 1.0, defaults.hudOpacity),
      hudMode: sanitizeHudMode(parsed.hudMode, defaults.hudMode),
      hudMargin: clampRange(parsed.hudMargin, 0, 32, defaults.hudMargin),
      offscreenIndicators:
        typeof parsed.offscreenIndicators === 'boolean'
          ? parsed.offscreenIndicators
          : defaults.offscreenIndicators,
      cockpitDamageFx:
        typeof parsed.cockpitDamageFx === 'boolean'
          ? parsed.cockpitDamageFx
          : defaults.cockpitDamageFx,
      reducedFlashes:
        typeof parsed.reducedFlashes === 'boolean'
          ? parsed.reducedFlashes
          : defaults.reducedFlashes,
      highContrastCombat:
        typeof parsed.highContrastCombat === 'boolean'
          ? parsed.highContrastCombat
          : defaults.highContrastCombat,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : defaults.hapticsEnabled,
      visualCaptions:
        typeof parsed.visualCaptions === 'boolean'
          ? parsed.visualCaptions
          : defaults.visualCaptions,
      mobileControls: {
        movePos: sanitizeTouchPoint(rawMobile?.movePos, defaults.mobileControls.movePos),
        aimPos: sanitizeTouchPoint(rawMobile?.aimPos, defaults.mobileControls.aimPos),
        dashPos: sanitizeTouchPoint(rawMobile?.dashPos, defaults.mobileControls.dashPos),
        abilityPos: sanitizeTouchPoint(rawMobile?.abilityPos, defaults.mobileControls.abilityPos),
        stickScale: clampRange(
          rawMobile?.stickScale,
          0.65,
          1.45,
          defaults.mobileControls.stickScale
        ),
        dashScale: clampRange(
          rawMobile?.dashScale,
          0.75,
          1.45,
          defaults.mobileControls.dashScale
        ),
        fixedSticks:
          typeof rawMobile?.fixedSticks === 'boolean'
            ? rawMobile.fixedSticks
            : defaults.mobileControls.fixedSticks,
        opacity: clampRange(rawMobile?.opacity, 0.35, 1.0, defaults.mobileControls.opacity),
      },
      keyboardControls: {
        moveUp: sanitizeKeySlot(rawKb?.moveUp, defaults.keyboardControls.moveUp),
        moveDown: sanitizeKeySlot(rawKb?.moveDown, defaults.keyboardControls.moveDown),
        moveLeft: sanitizeKeySlot(rawKb?.moveLeft, defaults.keyboardControls.moveLeft),
        moveRight: sanitizeKeySlot(rawKb?.moveRight, defaults.keyboardControls.moveRight),
        shoot: sanitizeKeySlot(rawKb?.shoot, defaults.keyboardControls.shoot),
        dash: sanitizeKeySlot(rawKb?.dash, defaults.keyboardControls.dash),
        ability: sanitizeKeySlot(rawKb?.ability, defaults.keyboardControls.ability),
        pause: sanitizeKeySlot(rawKb?.pause, defaults.keyboardControls.pause),
        mute: sanitizeKeySlot(rawKb?.mute, defaults.keyboardControls.mute),
      },
      graphics: {
        quality: sanitizeGraphicsQuality(rawGraphics?.quality, defaults.graphics.quality),
        fpsLimit: sanitizeFpsLimit(rawGraphics?.fpsLimit, defaults.graphics.fpsLimit),
        showFps:
          typeof rawGraphics?.showFps === 'boolean'
            ? rawGraphics.showFps
            : defaults.graphics.showFps,
      },
    };
  } catch {
    return defaults;
  }
}

const EMPTY_UPGRADE_CHOICES: readonly UpgradeChoice[] = [];
const EMPTY_RISKS: readonly RiskId[] = [];
const EMPTY_UPGRADES: Readonly<Record<string, number>> = {};

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  score: 0,
  highScore: 0,
  combo: 1,
  comboTimerRatio: 0,
  wave: 1,
  hp: 4,
  maxHp: 4,
  overdriveRatio: 0,
  overdriveActive: false,
  dashReadyRatio: 1,
  abilityReadyRatio: 1,
  abilityActive: false,
  abilityKind: 'SOLAR_PULSE',
  kills: 0,
  maxCombo: 1,
  waveBanner: null,
  newRecord: false,
  damageFlashRatio: 0,
  damagePulseId: 0,
  repairAnimRatio: 0,
  repairPulseId: 0,
  hullHealProgress: 0,
  isBoss: false,
  bossKind: null,
  bossHpRatio: 0,
  bossPhase: 1,
  upgradeTier: null,
  upgradeChoices: EMPTY_UPGRADE_CHOICES,
  upgradeRerolls: 1,
  upgradeRerollSeq: 0,
  riskOffer: null,
  risks: EMPTY_RISKS,
  upgrades: EMPTY_UPGRADES,
  upgradesVersion: 0,
  countdown: 0,
  shipId: 'SOLARIS',
  bastilhaShieldActive: false,
  tutorialStep: 0,
  tutorialProgress: 0,
};

function hudSnapshotsEqual(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.state === b.state &&
    a.score === b.score &&
    a.highScore === b.highScore &&
    a.combo === b.combo &&
    a.comboTimerRatio === b.comboTimerRatio &&
    a.wave === b.wave &&
    a.hp === b.hp &&
    a.maxHp === b.maxHp &&
    a.overdriveRatio === b.overdriveRatio &&
    a.overdriveActive === b.overdriveActive &&
    a.dashReadyRatio === b.dashReadyRatio &&
    a.abilityReadyRatio === b.abilityReadyRatio &&
    a.abilityActive === b.abilityActive &&
    a.abilityKind === b.abilityKind &&
    a.kills === b.kills &&
    a.maxCombo === b.maxCombo &&
    a.waveBanner === b.waveBanner &&
    a.newRecord === b.newRecord &&
    a.damageFlashRatio === b.damageFlashRatio &&
    a.damagePulseId === b.damagePulseId &&
    a.repairAnimRatio === b.repairAnimRatio &&
    a.repairPulseId === b.repairPulseId &&
    a.hullHealProgress === b.hullHealProgress &&
    a.isBoss === b.isBoss &&
    a.bossKind === b.bossKind &&
    a.bossHpRatio === b.bossHpRatio &&
    a.bossPhase === b.bossPhase &&
    a.upgradeTier === b.upgradeTier &&
    a.upgradeChoices === b.upgradeChoices &&
    a.upgradeRerolls === b.upgradeRerolls &&
    a.upgradeRerollSeq === b.upgradeRerollSeq &&
    a.riskOffer === b.riskOffer &&
    a.risks === b.risks &&
    a.upgradesVersion === b.upgradesVersion &&
    a.countdown === b.countdown &&
    a.shipId === b.shipId &&
    a.bastilhaShieldActive === b.bastilhaShieldActive &&
    a.tutorialStep === b.tutorialStep &&
    a.tutorialProgress === b.tutorialProgress
  );
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

function detectPreviewIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return Boolean(cap?.isNativePlatform?.());
  } catch {
    return false;
  }
}

function checkNeedsLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  if (isNativeApp()) return false;
  return (
    window.innerHeight > window.innerWidth &&
    (detectTouchDevice() || window.innerWidth < 900)
  );
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function isFullscreenApiAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  const rootEl = document.documentElement as FullscreenElement;
  return Boolean(rootEl.requestFullscreen || rootEl.webkitRequestFullscreen);
}

function detectStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

export default function App() {
  const { lang, numberLocale, t } = useI18n();
  const langRef = useRef(lang);
  langRef.current = lang;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SolarisEngine | null>(null);
  const audioRef = useRef<GameAudio | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [gameplaySettings, setGameplaySettings] = useState<GameplaySettings>(loadGameplaySettings);
  const [effectiveQuality, setEffectiveQuality] = useState<EffectiveQuality>(() =>
    gameplaySettings.graphics.quality === 'auto' ? 'medium' : gameplaySettings.graphics.quality
  );
  const [showAutoQualityToast, setShowAutoQualityToast] = useState(false);
  const autoQualityToastTimerRef = useRef<number | null>(null);
  const gameplaySaveTimerRef = useRef<number | null>(null);
  const pendingGameplaySaveRef = useRef<GameplaySettings | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const settingsAutoPausedRef = useRef(false);
  const portraitAutoPausedRef = useRef(false);
  const isCapturingKeyRef = useRef(false);
  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const [isTouch, setIsTouch] = useState<boolean>(detectTouchDevice);
  const [needsLandscape, setNeedsLandscape] = useState<boolean>(checkNeedsLandscape);
  const [isPreview] = useState<boolean>(detectPreviewIframe);
  const [isStandalonePwa] = useState<boolean>(detectStandalonePwa);
  const [isNativeApk] = useState(isNativeApp);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));
  const [fullscreenNotice, setFullscreenNotice] = useState<'preview' | 'unsupported' | null>(null);
  const fullscreenNoticeTimerRef = useRef<number | null>(null);
  const [showLore, setShowLore] = useState(false);
  const [showModes, setShowModes] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [pauseUpgradesOpen, setPauseUpgradesOpen] = useState(false);
  const pauseUpgradeTotal = useMemo(
    () => getActiveUpgrades(hud.upgrades).totalLevels,
    [hud.upgrades]
  );
  const [loreTab, setLoreTab] = useState<'mission' | 'sentinels'>('mission');
  const [showTutorial, setShowTutorial] = useState(false);
  const [disableFutureTutorial, setDisableFutureTutorial] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => !loadTutorialDisabled());
  const tutorialDisabledRef = useRef<boolean>(loadTutorialDisabled());
  const [fpsSample, setFpsSample] = useState<FpsSample | null>(null);
  const [isDebugMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  });
  const [benchmarkView, setBenchmarkView] = useState<BenchmarkViewState>(() => {
    if (typeof window === 'undefined') return 'closed';
    return new URLSearchParams(window.location.search).get('benchmark') === '1'
      ? 'setup'
      : 'closed';
  });
  const [benchmarkSelection, setBenchmarkSelection] = useState<BenchmarkQualityChoice>('current');
  const [benchmarkProgress, setBenchmarkProgress] = useState<BenchmarkProgress | null>(null);
  const [benchmarkReport, setBenchmarkReport] = useState<BenchmarkRunReport | null>(null);
  const [benchmarkHistory, setBenchmarkHistory] = useState<BenchmarkRunReport[]>(() =>
    loadBenchmarkHistory()
  );
  const [isolationProgress, setIsolationProgress] = useState<IsolationProgress | null>(null);
  const [isolationReport, setIsolationReport] = useState<IsolationBenchmarkReport | null>(null);
  const [diagnosticProgress, setDiagnosticProgress] = useState<DiagnosticProgress | null>(null);
  const [diagnosticReport, setDiagnosticReport] = useState<DiagnosticBenchmarkReport | null>(null);
  const lastBenchModeRef = useRef<'full' | 'isolation' | 'diagnostic'>('full');
  const [benchmarkAbortReason, setBenchmarkAbortReason] = useState<'cancelled' | 'hidden'>(
    'cancelled'
  );
  const benchmarkSelectionRef = useRef<BenchmarkQualityChoice>(benchmarkSelection);
  benchmarkSelectionRef.current = benchmarkSelection;
  const [saveSummary, setSaveSummary] = useState<SaveSummary | null>(() => loadSaveSummary());
  const [saveConfirmMode, setSaveConfirmMode] = useState<'load' | 'new' | null>(null);
  const [saveToast, setSaveToast] = useState<'saved' | 'error' | null>(null);
  const saveToastTimerRef = useRef<number | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummaryData | null>(null);
  const [achievementToast, setAchievementToast] = useState<AchievementId | null>(null);
  const achievementToastTimerRef = useRef<number | null>(null);
  const [showHangar, setShowHangar] = useState(false);
  const [hangarData, setHangarData] = useState<HangarData>(() => loadHangarData());
  const [hangarUnlockToast, setHangarUnlockToast] = useState<HangarUnlockToast | null>(null);
  const hangarToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const audio = new GameAudio();
    audioRef.current = audio;
    const isNative = isNativeApp();
    if (isNative) {
      audio.unlock();
      void audio.resume();
    }
    setMuted(audio.isMuted());
    setAudioSettings(audio.getSettings());

    const engine = new SolarisEngine(
      canvas,
      audio,
      (snapshot) => {
        setHud((prev) => (hudSnapshotsEqual(prev, snapshot) ? prev : snapshot));
      },
      () => {
        if (!tutorialDisabledRef.current && engine.getGameMode() === 'standard') {
          setDisableFutureTutorial(false);
          engine.setTutorialActive(true);
          engine.togglePause();
          setShowTutorial(true);
        }
      },
      (sample) => {
        setFpsSample(sample);
      },
      (quality, autoReduced) => {
        setEffectiveQuality(quality);
        setFpsSample((prev) => (prev ? { ...prev, effectiveQuality: quality } : prev));
        if (autoReduced) {
          setShowAutoQualityToast(true);
          if (autoQualityToastTimerRef.current !== null) {
            window.clearTimeout(autoQualityToastTimerRef.current);
          }
          autoQualityToastTimerRef.current = window.setTimeout(() => {
            setShowAutoQualityToast(false);
            autoQualityToastTimerRef.current = null;
          }, 3000);
        }
      }
    );
    engine.setLanguage(langRef.current);
    engine.setGameplaySettings(loadGameplaySettings());
    engine.setDebugProfiling(isDebugMode);
    engine.setRotated90(false);
    engine.setOnSaveChanged((summary) => {
      setSaveSummary(summary);
    });
    engine.setOnRunComplete((summary) => {
      void loadGameOverSummary();
      setRunSummary(summary);
    });
    engine.setOnAchievementUnlocked((id) => {
      void loadAchievementToast();
      setAchievementToast(id);
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
      }
      achievementToastTimerRef.current = window.setTimeout(() => {
        setAchievementToast(null);
        achievementToastTimerRef.current = null;
      }, 2500);
    });
    engine.setOnHangarUnlock((item) => {
      setHangarData(engine.getHangarData());
      setHangarUnlockToast(item);
      if (hangarToastTimerRef.current !== null) {
        window.clearTimeout(hangarToastTimerRef.current);
      }
      hangarToastTimerRef.current = window.setTimeout(() => {
        setHangarUnlockToast(null);
        hangarToastTimerRef.current = null;
      }, 2500);
    });
    engineRef.current = engine;
    engine.startLoop();

    const onFirstTouch = () => {
      setIsTouch(true);
      setNeedsLandscape(checkNeedsLandscape());
    };
    const onOrientationOrResize = () => {
      setNeedsLandscape(checkNeedsLandscape());
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    window.addEventListener('resize', onOrientationOrResize);
    window.addEventListener('orientationchange', onOrientationOrResize);

    const onNativeAudioVisibility = () => {
      if (document.visibilityState === 'visible') {
        void audio.resume();
      }
    };
    const onNativeAudioFocus = () => {
      void audio.resume();
    };
    let nativeResumeTimer400: number | null = null;
    let nativeResumeTimer1500: number | null = null;
    if (isNative) {
      document.addEventListener('visibilitychange', onNativeAudioVisibility);
      window.addEventListener('focus', onNativeAudioFocus);
      nativeResumeTimer400 = window.setTimeout(() => {
        void audio.resume();
        nativeResumeTimer400 = null;
      }, 400);
      nativeResumeTimer1500 = window.setTimeout(() => {
        void audio.resume();
        nativeResumeTimer1500 = null;
      }, 1500);
    }

    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const preloadModalChunks = () => {
      if (!tutorialDisabledRef.current) {
        void loadTutorialModal();
      }
      if (loadSaveSummary() !== null) {
        void loadSaveConfirmModal();
        void loadCountdownOverlay();
      }
      if (new URLSearchParams(window.location.search).get('benchmark') === '1') {
        void loadBenchmarkModal();
      }
    };
    let idleId: number | null = null;
    let idleTimeoutId: number | null = null;
    if (typeof idleWin.requestIdleCallback === 'function') {
      idleId = idleWin.requestIdleCallback(preloadModalChunks, { timeout: 2500 });
    } else {
      idleTimeoutId = window.setTimeout(preloadModalChunks, 1500);
    }

    return () => {
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('resize', onOrientationOrResize);
      window.removeEventListener('orientationchange', onOrientationOrResize);
      if (isNative) {
        document.removeEventListener('visibilitychange', onNativeAudioVisibility);
        window.removeEventListener('focus', onNativeAudioFocus);
        if (nativeResumeTimer400 !== null) {
          window.clearTimeout(nativeResumeTimer400);
          nativeResumeTimer400 = null;
        }
        if (nativeResumeTimer1500 !== null) {
          window.clearTimeout(nativeResumeTimer1500);
          nativeResumeTimer1500 = null;
        }
      }
      if (idleId !== null && typeof idleWin.cancelIdleCallback === 'function') {
        idleWin.cancelIdleCallback(idleId);
      }
      if (idleTimeoutId !== null) {
        window.clearTimeout(idleTimeoutId);
      }
      if (autoQualityToastTimerRef.current !== null) {
        window.clearTimeout(autoQualityToastTimerRef.current);
        autoQualityToastTimerRef.current = null;
      }
      if (saveToastTimerRef.current !== null) {
        window.clearTimeout(saveToastTimerRef.current);
        saveToastTimerRef.current = null;
      }
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
        achievementToastTimerRef.current = null;
      }
      if (hangarToastTimerRef.current !== null) {
        window.clearTimeout(hangarToastTimerRef.current);
        hangarToastTimerRef.current = null;
      }
      audio.stopPauseHum();
      audio.stopWarningVoice();
      engine.setOnSaveChanged(undefined);
      engine.setOnRunComplete(undefined);
      engine.setOnAchievementUnlocked(undefined);
      engine.setOnHangarUnlock(undefined);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const syncFullscreen = () => {
      const active = Boolean(getFullscreenElement());
      setIsFullscreen(active);
      if (active) {
        setFullscreenNotice(null);
      }
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      if (fullscreenNoticeTimerRef.current !== null) {
        window.clearTimeout(fullscreenNoticeTimerRef.current);
        fullscreenNoticeTimerRef.current = null;
      }
    };
  }, []);

  const triggerFullscreenNotice = useCallback((kind: 'preview' | 'unsupported') => {
    setFullscreenNotice(kind);
    if (fullscreenNoticeTimerRef.current !== null) {
      window.clearTimeout(fullscreenNoticeTimerRef.current);
    }
    fullscreenNoticeTimerRef.current = window.setTimeout(() => {
      setFullscreenNotice(null);
      fullscreenNoticeTimerRef.current = null;
    }, 6500);
  }, []);

  const tryEnterFullscreen = useCallback(async () => {
    if (isNativeApk) return;
    const doc = document as FullscreenDocument;
    const apiDisabled =
      doc.fullscreenEnabled === false && doc.webkitFullscreenEnabled !== true;

    if (apiDisabled || !isFullscreenApiAvailable()) {
      triggerFullscreenNotice(isPreview ? 'preview' : 'unsupported');
      return;
    }

    const requestOnElement = async (el: FullscreenElement | null): Promise<boolean> => {
      if (!el) return false;
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
          return Boolean(getFullscreenElement());
        } catch {
          try {
            await el.requestFullscreen();
            return Boolean(getFullscreenElement());
          } catch {
            return false;
          }
        }
      }
      if (el.webkitRequestFullscreen) {
        try {
          const maybePromise = el.webkitRequestFullscreen();
          if (maybePromise && typeof maybePromise.then === 'function') {
            await maybePromise;
          } else {
            await new Promise((resolve) => window.setTimeout(resolve, 60));
          }
          return Boolean(getFullscreenElement());
        } catch {
          return false;
        }
      }
      return false;
    };

    let entered = Boolean(getFullscreenElement());
    if (!entered) {
      entered = await requestOnElement(document.documentElement as FullscreenElement);
      if (!entered) {
        entered = await requestOnElement(rootContainerRef.current as FullscreenElement | null);
      }
    }

    const active = Boolean(getFullscreenElement()) || entered;
    setIsFullscreen(active);

    if (active) {
      setFullscreenNotice(null);
      const orientation = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape').catch(() => {});
      }
    } else {
      triggerFullscreenNotice(isPreview ? 'preview' : 'unsupported');
    }
  }, [isNativeApk, isPreview, triggerFullscreenNotice]);

  const handleToggleFullscreen = useCallback(async () => {
    if (isNativeApk) return;
    const activeEl = getFullscreenElement();
    if (activeEl) {
      const doc = document as FullscreenDocument;
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore exit failure
      }
      const orientation = screen.orientation as { unlock?: () => void } | undefined;
      try {
        orientation?.unlock?.();
      } catch {
        // Ignore orientation unlock failure
      }
      setIsFullscreen(Boolean(getFullscreenElement()));
      return;
    }
    await tryEnterFullscreen();
  }, [isNativeApk, tryEnterFullscreen]);

  const playHover = useCallback(() => {
    audioRef.current?.playUiHover();
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!audioRef.current) return;
    const nextMuted = audioRef.current.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      audioRef.current.playUiClick('tab');
    }
  }, []);

  const handleAudioSettingsChange = useCallback((partial: Partial<AudioSettings>) => {
    if (!audioRef.current) return;
    const updated = audioRef.current.updateSettings(partial);
    setAudioSettings(updated);
  }, []);

  const handleGameplaySettingsChange = useCallback((partial: GameplaySettingsPatch) => {
    if (
      partial.offscreenIndicators !== undefined ||
      partial.cockpitDamageFx !== undefined ||
      partial.hudMode !== undefined ||
      partial.mobileControls?.fixedSticks !== undefined ||
      partial.keyboardControls !== undefined ||
      partial.graphics !== undefined
    ) {
      audioRef.current?.playUiClick('tab');
    }
    setGameplaySettings((prev) => {
      const next: GameplaySettings = {
        ...prev,
        ...partial,
        mobileControls: {
          ...prev.mobileControls,
          ...(partial.mobileControls ?? {}),
        },
        keyboardControls: {
          ...prev.keyboardControls,
          ...(partial.keyboardControls ?? {}),
        },
        graphics: {
          ...prev.graphics,
          ...(partial.graphics ?? {}),
        },
      };
      engineRef.current?.setGameplaySettings(next);
      if (partial.graphics?.quality !== undefined) {
        const nextEffective: EffectiveQuality =
          next.graphics.quality === 'auto' ? 'medium' : next.graphics.quality;
        setEffectiveQuality(nextEffective);
        setFpsSample((prev) => (prev ? { ...prev, effectiveQuality: nextEffective } : prev));
        setShowAutoQualityToast(false);
      }
      pendingGameplaySaveRef.current = next;
      if (gameplaySaveTimerRef.current !== null) {
        window.clearTimeout(gameplaySaveTimerRef.current);
      }
      gameplaySaveTimerRef.current = window.setTimeout(() => {
        gameplaySaveTimerRef.current = null;
        const pending = pendingGameplaySaveRef.current;
        pendingGameplaySaveRef.current = null;
        if (!pending) return;
        try {
          localStorage.setItem(GAMEPLAY_SETTINGS_KEY, JSON.stringify(pending));
        } catch {
          // Ignore storage failures
        }
      }, 150);
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (gameplaySaveTimerRef.current !== null) {
        window.clearTimeout(gameplaySaveTimerRef.current);
        gameplaySaveTimerRef.current = null;
      }
      const pending = pendingGameplaySaveRef.current;
      pendingGameplaySaveRef.current = null;
      if (!pending) return;
      try {
        localStorage.setItem(GAMEPLAY_SETTINGS_KEY, JSON.stringify(pending));
      } catch {
        // Ignore storage failures
      }
    };
  }, []);

  const handleTestSfx = useCallback(() => {
    const shipId = engineRef.current?.getActiveShipId() ?? hangarData.selectedShip;
    audioRef.current?.preloadShotSamples(shipId);
    audioRef.current?.playShoot(false, shipId);
  }, [hangarData.selectedShip]);

  const handleTestVoice = useCallback(() => {
    audioRef.current?.playWarningVoice(true);
  }, []);

  const handleResetSettings = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    if (gameplaySaveTimerRef.current !== null) {
      window.clearTimeout(gameplaySaveTimerRef.current);
      gameplaySaveTimerRef.current = null;
    }
    pendingGameplaySaveRef.current = null;
    if (audioRef.current) {
      const nextMuted = audioRef.current.setMuted(false);
      setMuted(nextMuted);
      const nextAudio = audioRef.current.updateSettings(DEFAULT_AUDIO_SETTINGS);
      setAudioSettings(nextAudio);
    }
    const nextGameplay = cloneDefaultGameplaySettings();
    setGameplaySettings(nextGameplay);
    const nextEffective: EffectiveQuality =
      nextGameplay.graphics.quality === 'auto' ? 'medium' : nextGameplay.graphics.quality;
    setEffectiveQuality(nextEffective);
    setFpsSample((prev) => (prev ? { ...prev, effectiveQuality: nextEffective } : prev));
    setShowAutoQualityToast(false);
    engineRef.current?.setGameplaySettings(nextGameplay);
    tutorialDisabledRef.current = false;
    setTutorialEnabled(true);
    try {
      localStorage.setItem(GAMEPLAY_SETTINGS_KEY, JSON.stringify(nextGameplay));
      localStorage.setItem(TUTORIAL_DISABLED_KEY, 'false');
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleToggleTutorialEnabled = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setTutorialEnabled((prev) => {
      const next = !prev;
      tutorialDisabledRef.current = !next;
      try {
        localStorage.setItem(TUTORIAL_DISABLED_KEY, next ? 'false' : 'true');
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  const handleOpenSettings = useCallback(() => {
    audioRef.current?.playUiClick('secondary');
    const activeShip = engineRef.current?.getActiveShipId() ?? hangarData.selectedShip;
    audioRef.current?.preloadShotSamples(activeShip);
    if (hud.state === 'PLAYING' || hud.state === 'COUNTDOWN') {
      settingsAutoPausedRef.current = true;
      engineRef.current?.togglePause();
    } else {
      settingsAutoPausedRef.current = false;
    }
    setShowSettings(true);
  }, [hud.state, hangarData.selectedShip]);

  const handleCloseSettings = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setShowSettings(false);
    if (settingsAutoPausedRef.current) {
      settingsAutoPausedRef.current = false;
      engineRef.current?.togglePause();
    }
  }, []);

  const handleOpenBenchmark = useCallback(() => {
    audioRef.current?.playUiClick('primary');
    void loadBenchmarkModal();
    setShowSettings(false);
    setBenchmarkHistory(loadBenchmarkHistory());
    setBenchmarkView('setup');
  }, []);

  const handleCloseBenchmark = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setBenchmarkView('closed');
    setBenchmarkProgress(null);
    setIsolationProgress(null);
    setIsolationReport(null);
    setDiagnosticProgress(null);
    setDiagnosticReport(null);
    if (settingsAutoPausedRef.current) {
      settingsAutoPausedRef.current = false;
      if (engineRef.current?.getState() === 'PAUSED') {
        engineRef.current.togglePause();
      }
    }
  }, []);

  const handleStartBenchmark = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    audioRef.current?.playUiClick('primary');
    settingsAutoPausedRef.current = false;
    setShowSettings(false);
    setShowLore(false);
    setShowTutorial(false);
    lastBenchModeRef.current = 'full';
    setIsolationProgress(null);
    setIsolationReport(null);
    setDiagnosticProgress(null);
    setDiagnosticReport(null);

    const chosen = benchmarkSelectionRef.current;
    const qualities = getBenchmarkQualities(chosen, effectiveQuality);
    setBenchmarkProgress({
      passIndex: 0,
      passCount: qualities.length,
      quality: qualities[0],
      elapsedSec: 0,
      totalSec: BENCHMARK_TOTAL_SEC,
      inWarmup: true,
      phase: 'warmup',
    });
    setBenchmarkView('running');

    engine.startBenchmark({
      qualities,
      onProgress: (p) => {
        setBenchmarkProgress(p);
      },
      onComplete: (results) => {
        const nextReport: BenchmarkRunReport = {
          id: `bench_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestampIso: new Date().toISOString(),
          appVersion: getAppVersion(),
          selection: chosen,
          results,
        };
        const updatedHistory = saveBenchmarkRunToHistory(nextReport);
        setBenchmarkHistory(updatedHistory);
        setBenchmarkReport(nextReport);
        setBenchmarkProgress(null);
        setBenchmarkView('results');
      },
      onAborted: (reason) => {
        setBenchmarkProgress(null);
        setBenchmarkAbortReason(reason);
        setBenchmarkView(reason === 'hidden' ? 'aborted' : 'closed');
      },
    });
  }, [effectiveQuality]);

  const handleStartIsolation = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    audioRef.current?.playUiClick('primary');
    settingsAutoPausedRef.current = false;
    setShowSettings(false);
    setShowLore(false);
    setShowTutorial(false);
    lastBenchModeRef.current = 'isolation';
    setBenchmarkProgress(null);
    setBenchmarkReport(null);
    setDiagnosticProgress(null);
    setDiagnosticReport(null);

    const chosen = benchmarkSelectionRef.current;
    const targetQuality =
      chosen === 'high' || chosen === 'medium' || chosen === 'low' ? chosen : effectiveQuality;

    setIsolationProgress({
      sceneIndex: 0,
      sceneCount: 4,
      scene: 'bg',
      quality: targetQuality,
      elapsedSec: 0,
      totalSec: BENCHMARK_ISOLATION_SCENE_SEC,
    });
    setBenchmarkView('running');

    engine.startIsolationBenchmark({
      quality: targetQuality,
      onProgress: (p) => {
        setIsolationProgress(p);
      },
      onComplete: (nextReport) => {
        saveIsolationRunToHistory(nextReport);
        setIsolationReport(nextReport);
        setIsolationProgress(null);
        setBenchmarkView('results');
      },
      onAborted: (reason) => {
        setIsolationProgress(null);
        setBenchmarkAbortReason(reason);
        setBenchmarkView(reason === 'hidden' ? 'aborted' : 'closed');
      },
    });
  }, [effectiveQuality]);

  const handleStartDiagnostic = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    audioRef.current?.playUiClick('primary');
    settingsAutoPausedRef.current = false;
    setShowSettings(false);
    setShowLore(false);
    setShowTutorial(false);
    lastBenchModeRef.current = 'diagnostic';
    setBenchmarkProgress(null);
    setBenchmarkReport(null);
    setIsolationProgress(null);
    setIsolationReport(null);

    const chosen = benchmarkSelectionRef.current;
    const targetQuality =
      chosen === 'high' || chosen === 'medium' || chosen === 'low' ? chosen : effectiveQuality;

    setDiagnosticProgress({
      sceneIndex: 0,
      sceneCount: BENCHMARK_DIAGNOSTIC_SCENES.length,
      scene: 'diag_empty_raf',
      quality: targetQuality,
      elapsedSec: 0,
      totalSec: BENCHMARK_DIAGNOSTIC_SCENE_SEC,
      hideHud: true,
      disableDamageFx: false,
    });
    setBenchmarkView('running');

    engine.startDiagnosticBenchmark({
      quality: targetQuality,
      onProgress: (p) => {
        setDiagnosticProgress(p);
      },
      onComplete: (nextReport) => {
        saveDiagnosticRunToHistory(nextReport);
        setDiagnosticReport(nextReport);
        setDiagnosticProgress(null);
        setBenchmarkView('results');
      },
      onAborted: (reason) => {
        setDiagnosticProgress(null);
        setBenchmarkAbortReason(reason);
        setBenchmarkView(reason === 'hidden' ? 'aborted' : 'closed');
      },
    });
  }, [effectiveQuality]);

  const handleRetryBenchmark = useCallback(() => {
    if (lastBenchModeRef.current === 'diagnostic') {
      handleStartDiagnostic();
    } else if (lastBenchModeRef.current === 'isolation') {
      handleStartIsolation();
    } else {
      handleStartBenchmark();
    }
  }, [handleStartBenchmark, handleStartDiagnostic, handleStartIsolation]);

  const handleCancelRunningBenchmark = useCallback(() => {
    audioRef.current?.playUiClick('secondary');
    engineRef.current?.cancelBenchmark();
  }, []);

  const handleDashPress = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleAbilityPress = useCallback(() => {
    engineRef.current?.triggerAbility();
  }, []);

  const handlePlayTabSound = useCallback(() => {
    audioRef.current?.playUiClick('tab');
  }, []);

  const handleCaptureKeyChange = useCallback((capturing: boolean) => {
    isCapturingKeyRef.current = capturing;
  }, []);

  useEffect(() => {
    const benchmarkDialogBlocking =
      benchmarkView !== 'closed' && benchmarkView !== 'running';
    engineRef.current?.setInputSuspended(
      showSettings || benchmarkDialogBlocking || saveConfirmMode !== null
    );
  }, [showSettings, benchmarkView, saveConfirmMode]);

  useEffect(() => {
    const muteSlot = gameplaySettings.keyboardControls.mute;
    const matchesMute = (code: string) =>
      code !== '' && (muteSlot.primary === code || muteSlot.secondary === code);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isCapturingKeyRef.current) return;
      if (matchesMute(e.code)) {
        handleToggleMute();
      } else if (e.code === 'Escape' && showSettings) {
        e.preventDefault();
        handleCloseSettings();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (isCapturingKeyRef.current) return;
      if (matchesMute(`Mouse${e.button}`)) {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [gameplaySettings.keyboardControls.mute, handleToggleMute, handleCloseSettings, showSettings]);

  const triggerSaveToast = useCallback((kind: 'saved' | 'error') => {
    setSaveToast(kind);
    if (saveToastTimerRef.current !== null) {
      window.clearTimeout(saveToastTimerRef.current);
    }
    saveToastTimerRef.current = window.setTimeout(() => {
      setSaveToast(null);
      saveToastTimerRef.current = null;
    }, 1500);
  }, []);

  const handleStart = useCallback(() => {
    audioRef.current?.playUiClick('primary');
    setSaveConfirmMode(null);
    setRunSummary(null);
    setShowLore(false);
    setShowSettings(false);
    setShowTutorial(false);
    settingsAutoPausedRef.current = false;
    engineRef.current?.setTutorialActive(false);
    engineRef.current?.startNewGame();
  }, []);

  const handleRequestNewGame = useCallback(() => {
    const current = loadSaveSummary();
    setSaveSummary(current);
    if (current && hud.state !== 'GAME_OVER') {
      audioRef.current?.playUiClick('secondary');
      void loadSaveConfirmModal();
      setSaveConfirmMode('new');
      return;
    }
    handleStart();
  }, [handleStart, hud.state]);

  const handleSaveGame = useCallback(() => {
    const ok = engineRef.current?.saveGameNow() ?? false;
    audioRef.current?.playUiClick(ok ? 'primary' : 'secondary');
    triggerSaveToast(ok ? 'saved' : 'error');
  }, [triggerSaveToast]);

  const handleConfirmLoad = useCallback(() => {
    audioRef.current?.playUiClick('primary');
    setSaveConfirmMode(null);
    setRunSummary(null);
    setShowLore(false);
    setShowSettings(false);
    setShowTutorial(false);
    settingsAutoPausedRef.current = false;
    void loadCountdownOverlay();
    engineRef.current?.setTutorialActive(false);
    const loaded = engineRef.current?.loadSavedGame() ?? false;
    if (!loaded) {
      setSaveSummary(null);
    }
  }, []);

  const handleRequestLoad = useCallback(() => {
    const current = loadSaveSummary();
    setSaveSummary(current);
    if (!current) return;
    if (hud.state === 'TITLE_MENU') {
      handleConfirmLoad();
      return;
    }
    audioRef.current?.playUiClick('secondary');
    void loadSaveConfirmModal();
    setSaveConfirmMode('load');
  }, [handleConfirmLoad, hud.state]);

  const handleCancelSaveConfirm = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setSaveConfirmMode(null);
  }, []);

  const handleConfirmSaveDialog = useCallback(() => {
    if (saveConfirmMode === 'load') {
      handleConfirmLoad();
    } else if (saveConfirmMode === 'new') {
      handleStart();
    }
  }, [saveConfirmMode, handleConfirmLoad, handleStart]);

  const handleTogglePause = useCallback(() => {
    audioRef.current?.playUiClick('secondary');
    setShowLore(false);
    setSaveConfirmMode(null);
    if (engineRef.current?.getState() !== 'PAUSED') {
      setSaveSummary(loadSaveSummary());
    }
    engineRef.current?.togglePause();
  }, []);

  const handleReturnToTitle = useCallback(() => {
    audioRef.current?.playUiClick('secondary');
    if (engineRef.current?.getState() === 'GAME_OVER') {
      engineRef.current.clearSavedGame();
    }
    setSaveConfirmMode(null);
    setRunSummary(null);
    setShowLore(false);
    setShowTutorial(false);
    engineRef.current?.setTutorialActive(false);
    engineRef.current?.returnToTitle();
    setSaveSummary(loadSaveSummary());
  }, []);

  const handleOpenLore = useCallback(() => {
    audioRef.current?.playUiClick('secondary');
    setShowLore(true);
  }, []);

  const handleCloseLore = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setShowLore(false);
  }, []);

  const handleSelectLoreTab = useCallback((tab: 'mission' | 'sentinels') => {
    audioRef.current?.playUiClick('tab');
    setLoreTab(tab);
  }, []);

  const handleSkipCutscene = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    engineRef.current?.skipCutscene();
  }, []);

  const handleToggleDisableFutureTutorial = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    setDisableFutureTutorial((prev) => !prev);
  }, []);

  const handleConfirmTutorial = useCallback(() => {
    audioRef.current?.playUiClick('primary');
    if (disableFutureTutorial) {
      tutorialDisabledRef.current = true;
      setTutorialEnabled(false);
      try {
        localStorage.setItem(TUTORIAL_DISABLED_KEY, 'true');
      } catch {
        // Ignore storage failures
      }
    }
    setShowTutorial(false);
    engineRef.current?.setTutorialActive(false);
    // "Não mostrar de novo" vale a partir da próxima partida: esta ainda faz o tutorial interativo.
    engineRef.current?.startInteractiveTutorial();
    engineRef.current?.togglePause();
  }, [disableFutureTutorial]);

  const handleSkipInteractiveTutorial = useCallback(() => {
    audioRef.current?.playUiClick('tab');
    engineRef.current?.skipInteractiveTutorial();
  }, []);

  const handleSelectUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.selectUpgrade(id);
  }, []);

  const handleSelectRisk = useCallback(() => {
    engineRef.current?.selectRisk();
  }, []);

  const handleRerollUpgrades = useCallback(() => {
    engineRef.current?.rerollUpgrades();
  }, []);

  const isPlaying = hud.state === 'PLAYING';
  const isCountdown = hud.state === 'COUNTDOWN';
  const isTitle = hud.state === 'TITLE_MENU';
  const isCutscene = hud.state === 'INTRO_CUTSCENE';
  const isPaused = hud.state === 'PAUSED';
  const isUpgrade = hud.state === 'UPGRADE';
  const isGameOver = hud.state === 'GAME_OVER';
  const diagHideHud = benchmarkView === 'running' && Boolean(diagnosticProgress?.hideHud);
  const diagDisableDamageFx =
    benchmarkView === 'running' && Boolean(diagnosticProgress?.disableDamageFx);
  const warningActive =
    isPlaying && !diagHideHud && !diagDisableDamageFx && hud.hp === 1;

  // Astrolabic pause transition & subtle continuous pause hum (suppressed while tutorial overlay is open)
  const prevPausedRef = useRef(false);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const effectivelyPaused = isPaused && !showTutorial && !needsLandscape;
    if (effectivelyPaused !== prevPausedRef.current) {
      prevPausedRef.current = effectivelyPaused;
      if (!muted) {
        audio.playPauseTransition(effectivelyPaused);
      }
    }

    if (effectivelyPaused && !muted) {
      audio.startPauseHum();
    } else {
      audio.stopPauseHum();
    }
  }, [isPaused, showTutorial, needsLandscape, muted]);

  // Auto-pause active combat when rotated to portrait and resume when turned back to horizontal
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (needsLandscape) {
      const currentState = engine.getState();
      if (currentState === 'PLAYING' || currentState === 'COUNTDOWN') {
        portraitAutoPausedRef.current = true;
        engine.togglePause();
      }
    } else if (portraitAutoPausedRef.current) {
      portraitAutoPausedRef.current = false;
      if (engine.getState() === 'PAUSED' && !showSettings && !showTutorial) {
        engine.togglePause();
      }
    }
  }, [needsLandscape, showSettings, showTutorial]);

  // Periodic deep male ship-computer "Warning" voice while HP === 1 (critical hull) until death, repair, pause, or mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!warningActive || muted) {
      audio.stopWarningVoice();
      return;
    }

    audio.playWarningVoice(true, false);
    const id = window.setInterval(() => {
      audioRef.current?.playWarningVoice(true, true);
    }, 5800);

    return () => {
      window.clearInterval(id);
      audioRef.current?.stopWarningVoice();
    };
  }, [warningActive, muted]);

  const { mobileControls, keyboardControls, hudScale, hudOpacity, hudMode, hudMargin } =
    gameplaySettings;
  const menuHudScale = Math.max(0.85, Math.min(1.15, hudScale));
  const menuInvScalePct = menuHudScale > 1 ? `${(100 / menuHudScale).toFixed(2)}%` : undefined;
  const menuHudMarginStyle =
    hudMargin > 0 ? ({ '--hud-margin': `${hudMargin}px` } as CSSProperties) : undefined;
  const menuPanelStyle: CSSProperties | undefined =
    hudOpacity < 1 || menuHudScale !== 1
      ? {
          ...(hudOpacity < 1 ? { opacity: hudOpacity } : {}),
          ...(menuHudScale !== 1
            ? {
                transform: `scale(${menuHudScale})`,
                transformOrigin: 'center center',
                ...(menuInvScalePct ? { width: menuInvScalePct, height: menuInvScalePct } : {}),
              }
            : {}),
        }
      : undefined;
  const makeTitleBlockStyle = (origin: string): CSSProperties | undefined =>
    hudOpacity < 1 || menuHudScale !== 1
      ? {
          ...(hudOpacity < 1 ? { opacity: hudOpacity } : {}),
          ...(menuHudScale !== 1
            ? { transform: `scale(${menuHudScale})`, transformOrigin: origin }
            : {}),
        }
      : undefined;
  const moveSideCap =
    mobileControls.movePos.x < 0.5 ? t('side.leftCap') : t('side.rightCap');
  const aimSideCap =
    mobileControls.aimPos.x < 0.5 ? t('side.leftCap') : t('side.rightCap');
  const aimSideLower =
    mobileControls.aimPos.x < 0.5 ? t('side.leftLower') : t('side.rightLower');
  const desktopHintLine = t('title.hintDesktop', {
    moveKeys: formatMovementLabel(keyboardControls, lang),
    shootKeys: formatBindingPair(keyboardControls.shoot, lang),
    dashKeys: formatBindingPair(keyboardControls.dash, lang),
    pauseKeys: formatBindingPair(keyboardControls.pause, lang),
    muteKeys: formatBindingPair(keyboardControls.mute, lang),
  });

  return (
    <div ref={rootContainerRef} className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#0B1320]">
      <div className="relative h-full w-full overflow-hidden bg-[#0B1320] text-[#F4EFE6]">
      {/* Isolated 60fps Game Canvas */}
      <div className="absolute inset-0 will-change-transform">
        <canvas
          ref={canvasRef}
          className={`block h-full w-full touch-none ${isPlaying && !isTouch ? 'cursor-none' : 'cursor-default'}`}
        />
      </div>

      {/* TITLE SCREEN OVERLAY */}
      {isTitle && (
        <div
          className="absolute inset-0 z-20 flex flex-col justify-between overflow-hidden pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.85rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.85rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(2.5rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(2.5rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(2rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(2rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] md:pl-[calc(max(3.5rem,env(safe-area-inset-left))+var(--hud-margin,0px))] md:pr-[calc(max(3.5rem,env(safe-area-inset-right))+var(--hud-margin,0px))] md:pt-[calc(max(3.5rem,env(safe-area-inset-top))+var(--hud-margin,0px))] md:pb-[calc(max(3.5rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
          style={menuHudMarginStyle}
        >
          {/* Subtle directional scrim for crisp typography over the live 60fps warp-jump canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1320]/90 via-[#0B1320]/42 to-transparent"
          />

          {/* Top-left settings button & fullscreen toggle (>= 44px touch target) */}
          <div
            className="relative z-10 flex items-center justify-start gap-2.5"
            style={makeTitleBlockStyle('top left')}
          >
            <button
              type="button"
              onClick={handleOpenSettings}
              onMouseEnter={playHover}
              aria-label={t('common.settings')}
              className="solaris-btn-utility group flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <Settings className="h-[18px] w-[18px] transition-transform duration-200 group-hover:rotate-45" />
            </button>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiClick('secondary');
                setShowCodex(true);
              }}
              onMouseEnter={() => {
                playHover();
                void loadCodexModal();
              }}
              aria-label={t('codex.title')}
              title={t('codex.title')}
              className="solaris-btn-utility group flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            {!isStandalonePwa && !isNativeApk && (
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('tab');
                  void handleToggleFullscreen();
                }}
                onMouseEnter={playHover}
                aria-label={isFullscreen ? t('title.exitFullscreenAria') : t('title.fullscreenAria')}
                aria-pressed={isFullscreen}
                title={isFullscreen ? t('title.exitFullscreen') : t('title.fullscreen')}
                className="solaris-btn-utility flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {/* Focal Title Lockup & Primary CTA over calm left negative space */}
          <div
            className="relative z-10 max-w-md lg:max-w-xl space-y-3 sm:space-y-5"
            style={makeTitleBlockStyle('left center')}
          >
            <TitleLockup />

            {hudMode !== 'minimal' && (
              <p className="max-w-sm sm:max-w-md text-xs sm:text-base leading-relaxed text-[#F4EFE6]/82">
                {t('title.tagline')}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {saveSummary && (
                <button
                  type="button"
                  onClick={handleRequestLoad}
                  onMouseEnter={playHover}
                  className="solaris-btn-primary inline-flex min-h-[52px] flex-col items-center justify-center px-7 sm:px-8 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="relative z-10 inline-flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.14em] leading-none">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {t('save.continue')}
                  </span>
                  <span className="relative z-10 mt-1 font-mono text-[10px] font-semibold leading-none tracking-[0.04em] text-[#0B1320]/80 tabular-nums">
                    {t('save.subtitle', {
                      wave: saveSummary.wave,
                      score: saveSummary.score.toLocaleString(numberLocale),
                    })}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRequestNewGame}
                onMouseEnter={playHover}
                className={
                  saveSummary
                    ? 'solaris-btn-secondary inline-flex min-h-[52px] items-center justify-center gap-2.5 px-6 sm:px-7 font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap shrink-0 cursor-pointer'
                    : 'solaris-btn-primary inline-flex min-h-[50px] sm:min-h-[54px] items-center justify-center gap-2.5 px-8 sm:px-10 font-display text-sm sm:text-[15px] font-bold uppercase tracking-[0.16em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap shrink-0 cursor-pointer'
                }
              >
                <Play className="relative z-10 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span className="relative z-10">{t('title.play')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('secondary');
                  const eng = engineRef.current;
                  setHangarData(eng ? eng.getHangarData() : loadHangarData());
                  setShowHangar(true);
                }}
                onMouseEnter={() => {
                  playHover();
                  void loadHangarModal();
                }}
                className="solaris-btn-secondary group inline-flex min-h-[50px] sm:min-h-[52px] items-center justify-center gap-2.5 px-6 sm:px-7 font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Rocket
                  className="relative z-10 h-4 w-4 text-[#E8B84B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
                <span className="relative z-10">{t('title.hangar')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('secondary');
                  setShowModes(true);
                }}
                onMouseEnter={() => {
                  playHover();
                  void loadModesModal();
                }}
                className="solaris-btn-secondary inline-flex min-h-[50px] sm:min-h-[52px] items-center justify-center gap-2 px-5 font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Swords className="relative z-10 h-4 w-4 text-[#E8B84B]" aria-hidden="true" />
                <span className="relative z-10">{t('modes.openButton')}</span>
              </button>
            </div>

            {hud.highScore > 0 && (
              <div className="flex items-center gap-2.5 pt-0.5 text-xs sm:text-sm text-[#F4EFE6]/72">
                <span className="h-px w-5 bg-[#E8B84B]/55" aria-hidden="true" />
                <span>{t('title.highScore')}</span>
                <span className="inline-block h-1.5 w-1.5 rotate-45 bg-[#E8B84B]" aria-hidden="true" />
                <span className="font-mono font-semibold text-[#F6DC93] tabular-nums">
                  {hud.highScore.toLocaleString(numberLocale)}
                </span>
              </div>
            )}
          </div>

          {/* Single flat control-hint line adapted to touch vs desktop */}
          {hudMode === 'full' ? (
            <div
              className="relative z-10 flex items-center justify-between text-[11px] sm:text-xs text-[#F4EFE6]/65"
              style={makeTitleBlockStyle('bottom left')}
            >
              <p className="tracking-wide">
                {isTouch
                  ? t('title.hintTouch', { moveSide: moveSideCap, aimSide: aimSideCap })
                  : desktopHintLine}
              </p>
            </div>
          ) : (
            <div />
          )}
        </div>
      )}

      {/* CINEMATIC INTRO CUTSCENE SKIP BUTTON */}
      {isCutscene && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-end pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:p-6">
          <button
            type="button"
            onClick={handleSkipCutscene}
            onMouseEnter={playHover}
            className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-md border border-[#E8B84B]/45 bg-[#0B1320]/80 px-4 text-xs font-medium tracking-wider text-[#F4EFE6]/90 transition-colors duration-150 hover:border-[#E8B84B] hover:bg-[#132035] hover:text-[#E8B84B] cursor-pointer"
          >
            <span>{t('common.skip')}</span>
            <span aria-hidden="true" className="text-[#E8B84B]">
              ››
            </span>
          </button>
        </div>
      )}

      {/* CRACKED COCKPIT GLASS, BLUISH PRESSURIZATION & PULSING RED WARNING LIGHT */}
      {!isTitle && !isCutscene && !diagHideHud && !diagDisableDamageFx && gameplaySettings.cockpitDamageFx && (
        isDebugMode ? (
          <Profiler
            id="CockpitDamageOverlay"
            onRender={(_id, phase, actualDuration, baseDuration) => {
              if (import.meta.env.DEV) {
                console.log(
                  `[Perf][React] CockpitDamageOverlay (${phase}): actual=${actualDuration.toFixed(3)}ms base=${baseDuration.toFixed(3)}ms`
                );
              }
            }}
          >
            <CockpitDamageOverlay
              hp={hud.hp}
              maxHp={hud.maxHp}
              warningActive={warningActive}
              repairPulseId={hud.repairPulseId}
              reducedFlashes={gameplaySettings.reducedFlashes}
            />
          </Profiler>
        ) : (
          <CockpitDamageOverlay
            hp={hud.hp}
            maxHp={hud.maxHp}
            warningActive={warningActive}
            repairPulseId={hud.repairPulseId}
            reducedFlashes={gameplaySettings.reducedFlashes}
          />
        )
      )}

      {/* ACTIVE GAMEPLAY HUD (Low-occlusion, pointer-events-none, landscape safe-area insets) */}
      {!isTitle && !isCutscene && !diagHideHud && (
        <>
          <div
            className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between pl-[calc(max(1rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(1rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.65rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.5rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.5rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.5rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.5rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
            style={
              hudMargin > 0 ? ({ '--hud-margin': `${hudMargin}px` } as CSSProperties) : undefined
            }
          >
            {/* Top Perimeter HUD (3-column grid keeps Wave & Overdrive mathematically centered, never remounted on damage) */}
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <div className="grid grid-cols-3 items-start gap-2 sm:gap-4">
                <div className="justify-self-start flex flex-col items-start gap-1 min-w-0 max-w-full">
                  <ScoreComboHud
                    score={hud.score}
                    combo={hud.combo}
                    comboTimerRatio={hud.comboTimerRatio}
                    highScore={hud.highScore}
                    wave={hud.wave}
                    hudScale={hudScale}
                    hudOpacity={hudOpacity}
                    hudMode={hudMode}
                  />
                  {hudMode === 'full' && hud.upgradesVersion > 0 && (
                    <UpgradesHud
                      upgrades={hud.upgrades}
                      upgradesVersion={hud.upgradesVersion}
                      hudScale={hudScale}
                      hudOpacity={hudOpacity}
                      hudMode={hudMode}
                    />
                  )}
                </div>

                <WaveOverdriveHud
                  wave={hud.wave}
                  overdriveActive={hud.overdriveActive}
                  overdriveRatio={hud.overdriveRatio}
                  warningActive={warningActive}
                  shipId={hud.shipId}
                  hudScale={hudScale}
                  hudOpacity={hudOpacity}
                  hudMode={hudMode}
                />

                {/* Top-Right: Shields + Progressive Repair Indicator + Audio/Pause controls (>= 44px touch targets on mobile) */}
                <div className="justify-self-end flex flex-wrap-reverse items-center justify-end gap-2 sm:gap-3 min-w-0 max-w-full">
                  <ShieldsHullHud
                    hp={hud.hp}
                    maxHp={hud.maxHp}
                    damageFlashRatio={hud.damageFlashRatio}
                    repairAnimRatio={hud.repairAnimRatio}
                    repairPulseId={hud.repairPulseId}
                    hullHealProgress={hud.hullHealProgress}
                    bastilhaShieldActive={hud.bastilhaShieldActive}
                    shieldColor={hangarData.shieldColor}
                    hudScale={hudScale}
                    hudOpacity={hudOpacity}
                    hudMode={hudMode}
                  />

                  {benchmarkView !== 'running' && (
                    <HudActionButtons
                      isTouch={isTouch}
                      isPaused={isPaused}
                      onOpenSettings={handleOpenSettings}
                      onTogglePause={handleTogglePause}
                      onHover={playHover}
                    />
                  )}
                </div>
              </div>

              <BossHealthBarHud
                visible={hud.isBoss && hud.bossKind !== null}
                bossKind={hud.bossKind}
                bossHpRatio={hud.bossHpRatio}
                bossPhase={hud.bossPhase}
                hudScale={hudScale}
              />
            </div>

            {/* Non-blocking Wave Transition Banner (hidden/unmounted in minimal mode) */}
            {hudMode !== 'minimal' ? (
              <WaveBannerHud
                visible={Boolean(hud.waveBanner && isPlaying)}
                waveBanner={hud.waveBanner ?? ''}
                hudScale={hudScale}
                hudOpacity={hudOpacity}
                hudMode={hudMode}
              />
            ) : (
              <div />
            )}

            <div />
          </div>

          {/* Mobile Thumb-Zone Controls (Isolated from hudMargin & hudOpacity so touch targets never move or fade) */}
          {isTouch && isPlaying && benchmarkView !== 'running' && (
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.65rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
              <MobileControlsHud
                fixedSticks={mobileControls.fixedSticks}
                moveSideCap={moveSideCap}
                aimSideLower={aimSideLower}
                dashReadyRatio={hud.dashReadyRatio}
                abilityReadyRatio={hud.abilityReadyRatio}
                abilityActive={hud.abilityActive}
                abilityKind={hud.abilityKind}
                dashPos={mobileControls.dashPos}
                abilityPos={mobileControls.abilityPos}
                dashScale={mobileControls.dashScale}
                opacity={mobileControls.opacity}
                onDashPress={handleDashPress}
                onAbilityPress={handleAbilityPress}
              />
            </div>
          )}

          {/* Non-blocking visual caption for critical hull voice warning */}
          {warningActive && gameplaySettings.visualCaptions && benchmarkView !== 'running' && (
            <div
              role="alert"
              aria-live="assertive"
              className="pointer-events-none fixed bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded border border-[#E85D4A]/70 bg-[#1B0D10]/90 px-3 py-1.5 shadow-lg"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF8C7A]" aria-hidden="true" />
              <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FFE2DC] whitespace-nowrap">
                {t('caption.hullCritical')}
              </span>
            </div>
          )}

          {/* Non-blocking 3-step Interactive Arena Tutorial Prompt */}
          {isPlaying && hud.tutorialStep > 0 && benchmarkView !== 'running' && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-md border border-[#E8B84B]/55 bg-[#0B1320]/90 px-3 py-2 shadow-xl"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#E8B84B]/45 bg-[#E8B84B]/14 text-[#F6DC93]">
                {hud.tutorialStep === 1 && <Move className="h-4 w-4" aria-hidden="true" />}
                {hud.tutorialStep === 2 && <Crosshair className="h-4 w-4" aria-hidden="true" />}
                {hud.tutorialStep === 3 && <Zap className="h-4 w-4" aria-hidden="true" />}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#F4EFE6] whitespace-nowrap">
                    {hud.tutorialStep === 1
                      ? isTouch
                        ? t('tutorial.stepMoveTouch')
                        : t('tutorial.stepMoveDesktop', {
                            keys: formatMovementLabel(keyboardControls, lang),
                          })
                      : hud.tutorialStep === 2
                        ? isTouch
                          ? t('tutorial.stepShootTouch')
                          : t('tutorial.stepShootDesktop')
                        : isTouch
                          ? t('tutorial.stepDashTouch')
                          : t('tutorial.stepDashDesktop', {
                              keys: formatBindingPair(keyboardControls.dash, lang),
                            })}
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 rounded-full transition-all ${
                          step < hud.tutorialStep
                            ? 'w-2 bg-[#7AE4FF]'
                            : step === hud.tutorialStep
                              ? 'w-4 bg-[#E8B84B]'
                              : 'w-1.5 bg-[#F4EFE6]/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {(hud.tutorialStep === 1 || hud.tutorialStep === 2) && (
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#F4EFE6]/14">
                    <div
                      className="h-full rounded-full bg-[#E8B84B] transition-all duration-100"
                      style={{ width: `${Math.round(hud.tutorialProgress * 100)}%` }}
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleSkipInteractiveTutorial}
                className="pointer-events-auto ml-1 inline-flex h-8 shrink-0 items-center rounded border border-[#F4EFE6]/25 bg-[#132035] px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4EFE6]/80 transition-colors hover:border-[#E8B84B]/65 hover:text-[#F6DC93] cursor-pointer"
              >
                {t('tutorial.stepSkip')}
              </button>
            </div>
          )}
        </>
      )}

      {/* COUNTDOWN OVERLAY (Loaded on demand, integer 5..1) */}
      {isCountdown && !diagHideHud && hud.countdown > 0 && (
        <Suspense fallback={null}>
          <CountdownOverlay
            countdown={hud.countdown}
            wave={hud.wave}
            hudScale={hudScale}
          />
        </Suspense>
      )}

      {/* UPGRADE SELECTION MODAL (Lazy-loaded & memoized) */}
      {isUpgrade && hud.upgradeTier !== null && hud.upgradeChoices.length > 0 && !showSettings && (
        <Suspense fallback={null}>
          <UpgradeModal
            open={true}
            tier={hud.upgradeTier}
            choices={hud.upgradeChoices}
            rerolls={hud.upgradeRerolls}
            rerollSeq={hud.upgradeRerollSeq}
            riskOffer={hud.riskOffer}
            onSelectRisk={handleSelectRisk}
            upgrades={hud.upgrades}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            onSelect={handleSelectUpgrade}
            onReroll={handleRerollUpgrades}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* PAUSE MODAL */}
      {isPaused && !showSettings && !showTutorial && (
        <div
          className="animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#0B1320]/78 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
          style={menuHudMarginStyle}
        >
          <div
            className="flex h-full w-full items-center justify-center"
            style={menuPanelStyle}
          >
            {!showLore ? (
              <div
                key="pause-main"
                className="animate-modal-panel flex max-h-[94%] w-full max-w-sm flex-col overflow-y-auto touch-pan-y rounded-lg border border-[#E8B84B]/35 bg-[#101B2D] p-5 text-center shadow-2xl sm:max-w-2xl sm:flex-row sm:gap-5 sm:overflow-hidden sm:p-5 landscape:max-w-2xl landscape:flex-row landscape:gap-4 landscape:overflow-hidden landscape:p-4"
              >
                <div className="flex min-w-0 flex-col justify-center text-center sm:w-[235px] sm:shrink-0 landscape:w-[230px] landscape:shrink-0">
                  <h2 className="font-display text-2xl sm:text-2xl landscape:text-xl font-semibold tracking-[0.16em] text-[#F4EFE6]">
                    {t('pause.title')}
                  </h2>
                  <p className="mt-1.5 landscape:mt-1 text-xs sm:text-sm text-[#F4EFE6]/65">
                    {t('pause.status', {
                      wave: hud.wave,
                      score: hud.score.toLocaleString(numberLocale),
                    })}
                  </p>

                  <div className="mt-5 sm:mt-4 landscape:mt-2.5 flex flex-col gap-2 landscape:gap-1.5">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      onMouseEnter={playHover}
                      className="inline-flex min-h-[46px] landscape:min-h-[42px] w-full items-center justify-center gap-2 rounded-md bg-[#E8B84B] px-5 text-sm font-semibold text-[#0B1320] transition-colors duration-150 hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {t('pause.resume')}
                    </button>
                    <div className={saveSummary ? 'grid grid-cols-2 gap-2 landscape:gap-1.5' : 'flex'}>
                      <button
                        type="button"
                        onClick={handleSaveGame}
                        onMouseEnter={playHover}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-[#3EC1B0]/45 bg-[#132035] px-3 text-xs sm:text-sm font-medium text-[#7AE4FF] transition-colors duration-150 hover:border-[#7AE4FF] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7AE4FF] whitespace-nowrap cursor-pointer"
                      >
                        <Save className="h-4 w-4 shrink-0" />
                        {t('save.save')}
                      </button>
                      {saveSummary && (
                        <button
                          type="button"
                          onClick={handleRequestLoad}
                          onMouseEnter={playHover}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-[#E8B84B]/35 bg-[#132035] px-3 text-xs sm:text-sm font-medium text-[#E8B84B] transition-colors duration-150 hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
                        >
                          <Download className="h-4 w-4 shrink-0" />
                          {t('save.load')}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenLore}
                      onMouseEnter={playHover}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-[#E8B84B]/35 bg-[#132035] px-4 text-xs sm:text-sm font-medium text-[#E8B84B] transition-colors duration-150 hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      {t('pause.logs')}
                    </button>
                    <button
                      type="button"
                      onClick={handleRequestNewGame}
                      onMouseEnter={playHover}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-[#E8B84B]/25 bg-transparent px-4 text-xs sm:text-sm font-medium text-[#F4EFE6] transition-colors duration-150 hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      {t('pause.restart')}
                    </button>
                    <button
                      type="button"
                      onClick={handleReturnToTitle}
                      onMouseEnter={playHover}
                      className="inline-flex min-h-[40px] w-full items-center justify-center rounded-md text-xs font-medium text-[#F4EFE6]/65 transition-colors duration-150 hover:text-[#F4EFE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
                    >
                      {t('pause.mainMenu')}
                    </button>
                  </div>

                  {/* Portrait / narrow collapsible upgrades list */}
                  <div className="mt-3 border-t border-[#E8B84B]/18 pt-2.5 text-left sm:hidden landscape:hidden">
                    <button
                      type="button"
                      onClick={() => setPauseUpgradesOpen((prev) => !prev)}
                      aria-expanded={pauseUpgradesOpen}
                      className="inline-flex min-h-[40px] w-full items-center justify-between gap-2 rounded-md border border-[#E8B84B]/25 bg-[#0B1320]/55 px-3 text-[11px] font-semibold tracking-[0.08em] text-[#E8B84B] uppercase transition-colors hover:border-[#E8B84B]/55 cursor-pointer"
                    >
                      <span>{t('pause.upgrades', { count: pauseUpgradeTotal })}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                          pauseUpgradesOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {pauseUpgradesOpen && (
                      <PauseUpgradesList
                        upgrades={hud.upgrades}
                        showTitle={false}
                        className="mt-2 max-h-[34vh]"
                      />
                    )}
                  </div>
                </div>

                {/* Landscape / wide side-by-side upgrades list */}
                <div className="hidden min-h-0 flex-1 flex-col overflow-hidden border-l border-[#E8B84B]/18 pl-4 sm:flex landscape:flex">
                  <PauseUpgradesList
                    upgrades={hud.upgrades}
                    className="max-h-[min(calc(100dvh-5.5rem),420px)]"
                  />
                </div>
              </div>
          ) : (
              <div
                key="pause-lore"
                className="animate-modal-panel flex max-h-[94%] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/35 bg-[#101B2D] p-4 sm:p-6 shadow-2xl"
              >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E8B84B]/18 pb-3 sm:pb-4">
                <button
                  type="button"
                  onClick={handleCloseLore}
                  onMouseEnter={playHover}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#F4EFE6]/75 transition-colors duration-150 hover:text-[#E8B84B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t('common.back')}
                </button>
                <h2 className="font-display text-sm sm:text-lg font-semibold tracking-[0.12em] sm:tracking-[0.14em] text-[#F4EFE6] text-center truncate">
                  {t('lore.title')}
                </h2>
                <div className="w-12 sm:w-16 shrink-0" aria-hidden="true" />
              </div>

              {/* Segmented Filter Tabs */}
              <div className="mt-3 sm:mt-4 grid shrink-0 grid-cols-2 gap-1 rounded-md bg-[#0B1320] p-1 border border-[#E8B84B]/18">
                <button
                  type="button"
                  onClick={() => handleSelectLoreTab('mission')}
                  onMouseEnter={playHover}
                  className={`h-9 sm:h-10 rounded-sm text-xs font-semibold tracking-wide transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    loreTab === 'mission'
                      ? 'bg-[#E8B84B] text-[#0B1320]'
                      : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
                  }`}
                >
                  {t('lore.tabMission')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectLoreTab('sentinels')}
                  onMouseEnter={playHover}
                  className={`h-9 sm:h-10 rounded-sm text-xs font-semibold tracking-wide transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    loreTab === 'sentinels'
                      ? 'bg-[#E8B84B] text-[#0B1320]'
                      : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
                  }`}
                >
                  {t('lore.tabSentinels')}
                </button>
              </div>

              {/* Scrollable Lore Entries */}
              <div className="mt-3 sm:mt-4 min-h-0 flex-1 space-y-3 sm:space-y-4 overflow-y-auto pr-1 touch-pan-y">
                {LORE_ENTRIES.filter((entry) => entry.category === loreTab).map((entry) => {
                  const title = getLoreText(entry.title, lang);
                  return (
                    <article
                      key={entry.id}
                      className="flex gap-3 sm:gap-4 border-b border-[#E8B84B]/12 pb-3 sm:pb-4 last:border-b-0 last:pb-0"
                    >
                      <div className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-md border border-[#E8B84B]/25 bg-[#0B1320]">
                        <img
                          src={entry.imageSrc}
                          alt={title}
                          referrerPolicy="no-referrer"
                          className={
                            entry.imageSrc.endsWith('.webp')
                              ? 'h-full w-full object-contain p-1'
                              : 'h-full w-full object-cover'
                          }
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-sm sm:text-base font-semibold tracking-wide text-[#F4EFE6]">
                          {title}
                        </h3>
                        <p className="mt-0.5 text-[11px] sm:text-xs text-[#E8B84B]/80">
                          {getLoreText(entry.classification, lang)}
                        </p>
                        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-[#F4EFE6]/75">
                          {getLoreText(entry.summary, lang)}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {/* GAME OVER SUMMARY MODAL (lazy-loaded) */}
      {isGameOver && (
        <Suspense fallback={null}>
          <GameOverSummary
            summary={
              runSummary ?? {
                wave: hud.wave,
                maxWave: hud.wave,
                score: hud.score,
                highScore: hud.highScore,
                newRecord: hud.newRecord,
                timeSec: 0,
                kills: hud.kills,
                killsByType: [],
                miniBossesDefeated: 0,
                bossesDefeated: 0,
                maxCombo: hud.maxCombo,
                damageTaken: 0,
                sparksCollected: 0,
                dashesUsed: 0,
                grazes: 0,
                shotsFired: 0,
                shotsHit: 0,
                accuracyPct: 0,
                upgrades: { ...hud.upgrades },
                upgradeRarityCounts: { common: 0, rare: 0, legendary: 0 },
                rerollsUsed: 0,
                causeEnemyType: null,
                unlockedAchievements: [],
                shipId: hud.shipId,
                unlockedHangarItems: [],
                finishedAt: Date.now(),
              }
            }
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            onPlayAgain={handleStart}
            onReturnToMenu={handleReturnToTitle}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* MID-RUN ACHIEVEMENT TOAST */}
      {achievementToast && (
        <Suspense fallback={null}>
          <AchievementToast achievementId={achievementToast} />
        </Suspense>
      )}
      {/* HANGAR UNLOCK TOAST (2.5s, no backdrop-blur) */}
      {hangarUnlockToast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-ach-toast pointer-events-none fixed right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-2.5 rounded-md border border-[#7AE4FF]/60 bg-[#101B2D] px-3.5 py-2 shadow-xl ${
            achievementToast
              ? 'top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)]'
              : 'top-[max(0.75rem,env(safe-area-inset-top))]'
          }`}
        >
          <Rocket className="h-4 w-4 shrink-0 text-[#7AE4FF]" aria-hidden="true" />
          <div className="min-w-0 leading-tight">
            <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#E8B84B]">
              {t(hangarUnlockToast.kind === 'ship' ? 'hangar.shipKind' : 'hangar.skinKind')}
            </div>
            <div className="text-xs font-semibold text-[#F4EFE6] truncate">
              {t('hangar.unlockedToast', {
                name: t(
                  (hangarUnlockToast.kind === 'ship'
                    ? `ship.${hangarUnlockToast.id}.name`
                    : `skin.${hangarUnlockToast.id}.name`) as TranslationKey
                ),
              })}
            </div>
          </div>
        </div>
      )}
      {/* POST-CUTSCENE CONTROLS TUTORIAL MODAL */}
      {showTutorial && (
        <Suspense fallback={null}>
          <TutorialModal
            open={showTutorial}
            isTouch={isTouch}
            gameplaySettings={gameplaySettings}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            disableFutureTutorial={disableFutureTutorial}
            onToggleDisableFuture={handleToggleDisableFutureTutorial}
            onConfirm={handleConfirmTutorial}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* SETTINGS MODAL (only mounted while open) */}
      {showSettings && (
        <Suspense fallback={null}>
          <SettingsModal
            open={showSettings}
            rotated90={false}
            muted={muted}
            audioSettings={audioSettings}
            gameplaySettings={gameplaySettings}
            effectiveQuality={effectiveQuality}
            tutorialEnabled={tutorialEnabled}
            onToggleMute={handleToggleMute}
            onAudioChange={handleAudioSettingsChange}
            onGameplayChange={handleGameplaySettingsChange}
            onToggleTutorialEnabled={handleToggleTutorialEnabled}
            onTestSfx={handleTestSfx}
            onTestVoice={handleTestVoice}
            onResetDefaults={handleResetSettings}
            onClose={handleCloseSettings}
            onHover={playHover}
            onPlayTabSound={handlePlayTabSound}
            onCaptureKeyChange={handleCaptureKeyChange}
            onOpenBenchmark={handleOpenBenchmark}
          />
        </Suspense>
      )}

      {/* HANGAR MODAL (lazy-loaded, no backdrop-blur) */}
      {showHangar && (
        <Suspense fallback={null}>
          <HangarModal
            hangarData={hangarData}
            effectiveQuality={effectiveQuality}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            getPreviewCanvas={(shipId: ShipId, skinId: SkinId) =>
              engineRef.current?.getShipPreviewCanvas(shipId, skinId) ?? null
            }
            onEquipShip={(shipId: ShipId) => {
              if (engineRef.current?.equipShip(shipId)) {
                setHangarData(engineRef.current.getHangarData());
              }
            }}
            onEquipSkin={(skinId: SkinId) => {
              if (engineRef.current?.equipSkin(skinId)) {
                setHangarData(engineRef.current.getHangarData());
              }
            }}
            onEquipShieldColor={(colorId: ShieldColorId) => {
              if (engineRef.current?.equipShieldColor(colorId)) {
                setHangarData(engineRef.current.getHangarData());
              }
            }}
            onEquipThrusterColor={(colorId: ThrusterColorId) => {
              if (engineRef.current?.equipThrusterColor(colorId)) {
                setHangarData(engineRef.current.getHangarData());
              }
            }}
            onClose={() => {
              audioRef.current?.playUiClick('tab');
              setShowHangar(false);
            }}
            onHover={playHover}
            onSelectSound={() => audioRef.current?.playUiClick('tab')}
            onEquipSound={() => audioRef.current?.playHangarEquip()}
            onFocusShip={(shipId: ShipId) => audioRef.current?.preloadShotSamples(shipId)}
          />
        </Suspense>
      )}

      {showModes && (
        <Suspense fallback={null}>
          <ModesModal
            open={showModes}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            onStart={(mode, modifiers) => {
              audioRef.current?.playUiClick('primary');
              setShowModes(false);
              setSaveConfirmMode(null);
              setRunSummary(null);
              setShowLore(false);
              setShowSettings(false);
              setShowTutorial(false);
              settingsAutoPausedRef.current = false;
              engineRef.current?.setTutorialActive(false);
              engineRef.current?.startNewGame({ mode, modifiers });
            }}
            onClose={() => {
              audioRef.current?.playUiClick('tab');
              setShowModes(false);
            }}
            onHover={playHover}
            onSelectSound={() => audioRef.current?.playUiClick('tab')}
          />
        </Suspense>
      )}

      {showCodex && (
        <Suspense fallback={null}>
          <CodexModal
            open={showCodex}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            onClose={() => {
              audioRef.current?.playUiClick('tab');
              setShowCodex(false);
            }}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* BENCHMARK MODE (Setup, Lightweight Running Bar, Results & Visibility Abort) */}
      {benchmarkView !== 'closed' && (
        <Suspense fallback={null}>
          <BenchmarkModal
            view={benchmarkView}
            selection={benchmarkSelection}
            effectiveQuality={effectiveQuality}
            fpsLimit={gameplaySettings.graphics.fpsLimit}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            progress={benchmarkProgress}
            report={benchmarkReport}
            history={benchmarkHistory}
            isolationProgress={isolationProgress}
            isolationReport={isolationReport}
            diagnosticProgress={diagnosticProgress}
            diagnosticReport={diagnosticReport}
            abortReason={benchmarkAbortReason}
            onSelectQuality={(choice) => {
              audioRef.current?.playUiClick('tab');
              setBenchmarkSelection(choice);
            }}
            onStart={handleStartBenchmark}
            onStartIsolation={handleStartIsolation}
            onStartDiagnostic={handleStartDiagnostic}
            onCancelRunning={handleCancelRunningBenchmark}
            onRetry={handleRetryBenchmark}
            onClose={handleCloseBenchmark}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* SAVE / LOAD / NEW GAME CONFIRMATION MODAL (Lazy-loaded, no backdrop-blur) */}
      {saveConfirmMode !== null && (
        <Suspense fallback={null}>
          <SaveConfirmModal
            open={saveConfirmMode !== null}
            mode={saveConfirmMode}
            hudScale={hudScale}
            hudOpacity={hudOpacity}
            hudMargin={hudMargin}
            onConfirm={handleConfirmSaveDialog}
            onCancel={handleCancelSaveConfirm}
            onHover={playHover}
          />
        </Suspense>
      )}

      {/* SAVE FEEDBACK TOAST (1.5s) */}
      {saveToast !== null && (
        <div
          role="status"
          aria-live="polite"
          style={{ zoom: hudScale }}
          className={`pointer-events-none fixed top-[max(1.25rem,env(safe-area-inset-top))] left-1/2 z-[60] -translate-x-1/2 rounded-md border px-4 py-2 text-xs font-semibold tracking-wide shadow-xl whitespace-nowrap ${
            saveToast === 'saved'
              ? 'border-[#7AE4FF]/55 bg-[#0D2234] text-[#7AE4FF]'
              : 'border-[#FF7B66]/55 bg-[#2A1416] text-[#FF7B66]'
          }`}
        >
          {saveToast === 'saved' ? t('save.savedToast') : t('save.errorToast')}
        </div>
      )}

      {/* SUBTLE AUTO-QUALITY DOWNGRADE TOAST (3s) */}
      {!diagHideHud && showAutoQualityToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-[max(2.35rem,calc(env(safe-area-inset-bottom)+1.95rem))] left-1/2 z-30 -translate-x-1/2 rounded-md border border-[#E8B84B]/35 bg-[#0B1320]/94 px-3 py-1 text-[11px] font-medium tracking-wide text-[#E8B84B] shadow-lg whitespace-nowrap"
        >
          {t('graphics.autoReducedToast')}
        </div>
      )}

      {/* DEBUG PROFILING PANEL (Only active with ?debug=1 in URL) */}
      {!diagHideHud && isDebugMode && fpsSample && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-sm border border-[#3EC1B0]/35 bg-[#0B1320]/90 px-2.5 py-0.5 font-mono text-[11px] leading-tight text-[#3EC1B0] whitespace-nowrap tabular-nums ${
            gameplaySettings.graphics.showFps
              ? 'bottom-[max(2.15rem,calc(env(safe-area-inset-bottom)+1.75rem))]'
              : 'bottom-[max(0.5rem,env(safe-area-inset-bottom))]'
          }`}
        >
          upd {fpsSample.updateMs.toFixed(1)} ms · ren {fpsSample.renderMs.toFixed(1)} ms · {t('fps.peak')}:{' '}
          {fpsSample.peakFrameMs.toFixed(1)} ms
          {fpsSample.peakCause
            ? ` · ${t('fps.cause')}: ${formatBenchmarkCause(fpsSample.peakCause, lang)}`
            : ''}{' '}
          · FPS {fpsSample.fps}
        </div>
      )}

      {/* FPS COUNTER OVERLAY (Bottom-center, non-interactive, updated every 500ms) */}
      {!diagHideHud && gameplaySettings.graphics.showFps && fpsSample && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 rounded-sm border border-[#E8B84B]/20 bg-[#0B1320]/85 px-2.5 py-0.5 font-mono text-[11px] leading-tight text-[#F4EFE6]/80 whitespace-nowrap tabular-nums"
        >
          <span
            className={`font-semibold ${
              fpsSample.fps >= 55
                ? 'text-[#4ADE80]'
                : fpsSample.fps >= 40
                  ? 'text-[#FACC15]'
                  : 'text-[#F87171]'
            }`}
          >
            {fpsSample.fps} FPS
          </span>
          <span className="text-[#F4EFE6]/50"> · </span>
          <span>{fpsSample.frameMs.toFixed(1)} ms</span>
          <span className="text-[#F4EFE6]/50"> · </span>
          <span>
            {t('fps.peak')}: {fpsSample.peakFrameMs.toFixed(1)} ms
            {fpsSample.peakCause
              ? ` · ${t('fps.cause')}: ${formatBenchmarkCause(fpsSample.peakCause, lang)}`
              : ''}
          </span>
          <span className="text-[#F4EFE6]/50"> · </span>
          <span>
            Q: {t(`quality.short.${fpsSample.effectiveQuality}`)}
          </span>
        </div>
      )}

      {/* ROTATE TO LANDSCAPE PROMPT */}
      {needsLandscape && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rotate-landscape-title"
          className="animate-modal-backdrop absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1320]/98 px-6 text-center"
        >
          <div className="relative flex h-24 w-24 items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[#E8B84B]/30"
            />
            <div
              aria-hidden="true"
              className="absolute inset-2.5 rounded-full border border-dashed border-[#E8B84B]/20"
            />
            <Smartphone className="animate-rotate-landscape h-10 w-10 text-[#E8B84B]" />
            <RotateCw
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-5 w-5 text-[#F4EFE6]/75"
            />
          </div>

          <h2
            id="rotate-landscape-title"
            className="mt-6 font-display text-xl font-semibold tracking-[0.14em] text-[#F4EFE6]"
          >
            {t('rotate.title')}
          </h2>
          <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#F4EFE6]/72">
            {t('rotate.description')}
          </p>

          {!isStandalonePwa && !isNativeApk && (
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiClick('primary');
                void tryEnterFullscreen();
              }}
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E8B84B]/45 bg-[#132035] px-5 text-xs font-semibold tracking-wide text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#182942] cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
              <span>{t('rotate.fullscreenBtn')}</span>
            </button>
          )}
        </div>
      )}

      {/* FULLSCREEN BLOCKED / UNSUPPORTED NOTICE */}
      {fullscreenNotice && (
        <div
          role="status"
          aria-live="polite"
          className="animate-modal-panel fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 z-[60] flex max-w-[min(92vw,30rem)] -translate-x-1/2 items-center gap-2.5 rounded-md border border-[#E8B84B]/45 bg-[#101B2D]/97 px-3.5 py-2.5 text-xs text-[#F4EFE6] shadow-2xl"
        >
          <span className="leading-snug">
            {fullscreenNotice === 'preview'
              ? t('fullscreen.blockedPreview')
              : t('fullscreen.unsupported')}
          </span>
          {fullscreenNotice === 'preview' && typeof window !== 'undefined' && (
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#E8B84B] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] whitespace-nowrap"
            >
              <span>{t('fullscreen.openNewTab')}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setFullscreenNotice(null)}
            aria-label={t('common.cancel')}
            className="shrink-0 rounded p-1 text-[#F4EFE6]/60 transition-colors hover:text-[#F4EFE6] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
