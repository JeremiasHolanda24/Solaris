import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Gamepad2,
  Gauge,
  Keyboard,
  Move,
  RotateCcw,
  Settings,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AudioSettings } from '../game/audio';
import { HangarData, SHIP_IDS, loadHangarData } from '../game/hangar';
import {
  ACHIEVEMENT_IDS,
  StoredStats,
  clearStats,
  formatDurationCompact,
  loadStats,
} from '../game/stats';
import {
  DEFAULT_GAMEPLAY_SETTINGS,
  DEFAULT_KEYBOARD_CONTROL_SETTINGS,
  DEFAULT_MOBILE_CONTROL_SETTINGS,
  EffectiveQuality,
  FpsLimit,
  GameplaySettings,
  GraphicsQuality,
  GraphicsSettings,
  HudMode,
  KeyBindingSlot,
  KeyboardAction,
  KeyboardControlSettings,
  MobileControlSettings,
  TouchPoint,
  formatKeyCode,
} from '../game/types';
import { handleTabListKeyDown, useFocusTrap } from '../hooks/useFocusTrap';
import { TranslationKey, useI18n } from '../i18n';

type SettingsTab = 'general' | 'mobile' | 'keyboard' | 'stats';
type DraggableControlKey = 'movePos' | 'aimPos' | 'dashPos' | 'abilityPos';
type BindingSlotKey = keyof KeyBindingSlot;

type GameplayPatch = Partial<
  Omit<GameplaySettings, 'mobileControls' | 'keyboardControls' | 'graphics'>
> & {
  mobileControls?: Partial<MobileControlSettings>;
  keyboardControls?: Partial<KeyboardControlSettings>;
  graphics?: Partial<GraphicsSettings>;
};

interface SettingsModalProps {
  open: boolean;
  rotated90: boolean;
  muted: boolean;
  audioSettings: AudioSettings;
  gameplaySettings: GameplaySettings;
  effectiveQuality: EffectiveQuality;
  tutorialEnabled: boolean;
  onToggleMute: () => void;
  onAudioChange: (partial: Partial<AudioSettings>) => void;
  onGameplayChange: (partial: GameplayPatch) => void;
  onToggleTutorialEnabled: () => void;
  onTestSfx: () => void;
  onTestVoice: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
  onHover: () => void;
  onPlayTabSound?: () => void;
  onCaptureKeyChange?: (capturing: boolean) => void;
  onOpenBenchmark: () => void;
}

interface SmoothSliderRowProps {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  rotated90: boolean;
  disabled?: boolean;
  formatValue?: (val: number) => string;
  onChange: (next: number) => void;
  onTest?: () => void;
  testLabel?: string;
}

function SmoothSliderRow({
  id,
  label,
  sublabel,
  value,
  min = 0,
  max = 1,
  step,
  rotated90,
  disabled = false,
  formatValue,
  onChange,
  onTest,
  testLabel,
}: SmoothSliderRowProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const clamped = Math.max(min, Math.min(max, value));
  const span = max - min || 1;
  const ratio = Math.max(0, Math.min(1, (clamped - min) / span));
  const pctFloat = ratio * 100;
  const displayPct = Math.round(clamped * 100);
  const displayText = formatValue ? formatValue(clamped) : `${displayPct}%`;

  const snapAndClamp = useCallback(
    (raw: number) => {
      const val = step ? min + Math.round((raw - min) / step) * step : raw;
      return Math.round(Math.max(min, Math.min(max, val)) * 100) / 100;
    },
    [max, min, step]
  );

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = trackRef.current;
      if (!el || disabled) return;
      const rect = el.getBoundingClientRect();
      let r: number;
      if (rotated90) {
        // Stage is rotated +90deg clockwise: local left->right maps to screen top->bottom
        r = rect.height > 0 ? (clientY - rect.top) / rect.height : 0;
      } else {
        r = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
      }
      const norm = Math.max(0, Math.min(1, r));
      const next = min + norm * span;
      onChange(snapAndClamp(next));
    },
    [disabled, min, onChange, rotated90, snapAndClamp, span]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const delta = step ? (e.shiftKey ? step * 2 : step) : (e.shiftKey ? 0.1 : 0.05) * span;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(snapAndClamp(clamped + delta));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(snapAndClamp(clamped - delta));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    }
  };

  return (
    <div className={`space-y-1 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span id={`${id}-label`} className="block text-xs font-medium text-[#F4EFE6] truncate">
            {label}
          </span>
          {sublabel && (
            <span className="block text-[11px] leading-tight text-[#F4EFE6]/72 truncate">
              {sublabel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onTest && (
            <button
              type="button"
              onClick={onTest}
              disabled={disabled || displayPct === 0}
              className="rounded border border-[#E8B84B]/30 bg-[#0B1320]/80 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#16263E] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              {testLabel}
            </button>
          )}
          <span className="w-11 text-right font-mono text-[11px] font-semibold text-[#E8B84B] tabular-nums">
            {displayText}
          </span>
        </div>
      </div>

      {/* Smooth 1:1 Pointer-Captured Track (orientation-aware for rotate-90 mobile stage) */}
      <div
        ref={trackRef}
        id={id}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={`${id}-label`}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={displayPct}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="group relative flex h-6 w-full touch-none select-none items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] disabled:cursor-not-allowed"
      >
        <div className="pointer-events-none relative h-1.5 w-full overflow-hidden rounded-xs bg-[#0B1320] border border-[#E8B84B]/25">
          <div
            className="h-full bg-gradient-to-r from-[#B98D34] to-[#E8B84B]"
            style={{ width: `${pctFloat}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#F4EFE6] bg-[#E8B84B] shadow-sm transition-transform duration-75 group-active:scale-115"
          style={{ left: `${pctFloat}%` }}
        />
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  sublabel: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ label, sublabel, checked, onToggle }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-2.5 rounded-md border border-[#E8B84B]/22 bg-[#0B1320]/65 px-2.5 py-2 text-left transition-colors hover:border-[#E8B84B]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
    >
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#F4EFE6] truncate">{label}</div>
        <div className="text-[11px] leading-tight text-[#F4EFE6]/72 truncate">{sublabel}</div>
      </div>
      <div
        className={`relative h-5 w-9 shrink-0 rounded-xs border transition-colors ${
          checked
            ? 'border-[#3EC1B0] bg-[#3EC1B0]/25'
            : 'border-[#F4EFE6]/20 bg-[#132035]'
        }`}
      >
        <div
          className={`absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 transition-all ${
            checked
              ? 'left-[20px] bg-[#3EC1B0]'
              : 'left-[4px] bg-[#F4EFE6]/45'
          }`}
        />
      </div>
    </button>
  );
}

const KEYBOARD_ACTION_KEYS: Array<{ action: KeyboardAction; labelKey: TranslationKey }> = [
  { action: 'moveUp', labelKey: 'kb.action.moveUp' },
  { action: 'moveDown', labelKey: 'kb.action.moveDown' },
  { action: 'moveLeft', labelKey: 'kb.action.moveLeft' },
  { action: 'moveRight', labelKey: 'kb.action.moveRight' },
  { action: 'shoot', labelKey: 'kb.action.shoot' },
  { action: 'dash', labelKey: 'kb.action.dash' },
  { action: 'ability', labelKey: 'kb.action.ability' },
  { action: 'pause', labelKey: 'kb.action.pause' },
  { action: 'mute', labelKey: 'kb.action.mute' },
];

const IGNORED_KEY_CODES = new Set([
  'MetaLeft',
  'MetaRight',
  'OSLeft',
  'OSRight',
  'ContextMenu',
  'Dead',
  'Unidentified',
]);

function clampTouchPoint(x: number, y: number): TouchPoint {
  return {
    x: Math.round(Math.max(0.06, Math.min(0.94, x)) * 1000) / 1000,
    y: Math.round(Math.max(0.18, Math.min(0.9, y)) * 1000) / 1000,
  };
}

function cloneDefaultMobile(): MobileControlSettings {
  return {
    movePos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.movePos },
    aimPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.aimPos },
    dashPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.dashPos },
    abilityPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.abilityPos },
    stickScale: DEFAULT_MOBILE_CONTROL_SETTINGS.stickScale,
    dashScale: DEFAULT_MOBILE_CONTROL_SETTINGS.dashScale,
    fixedSticks: DEFAULT_MOBILE_CONTROL_SETTINGS.fixedSticks,
    opacity: DEFAULT_MOBILE_CONTROL_SETTINGS.opacity,
  };
}

function cloneDefaultKeyboard(): KeyboardControlSettings {
  return {
    moveUp: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveUp },
    moveDown: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveDown },
    moveLeft: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveLeft },
    moveRight: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveRight },
    shoot: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.shoot },
    dash: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.dash },
    ability: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.ability },
    pause: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.pause },
    mute: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.mute },
  };
}

export function SettingsModal({
  open,
  rotated90,
  muted,
  audioSettings,
  gameplaySettings,
  effectiveQuality,
  tutorialEnabled,
  onToggleMute,
  onAudioChange,
  onGameplayChange,
  onToggleTutorialEnabled,
  onTestSfx,
  onTestVoice,
  onResetDefaults,
  onClose,
  onHover,
  onPlayTabSound,
  onCaptureKeyChange,
  onOpenBenchmark,
}: SettingsModalProps) {
  const { lang, setLang, numberLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [draggingMarker, setDraggingMarker] = useState<DraggableControlKey | null>(null);
  const [statsData, setStatsData] = useState<StoredStats>(() => loadStats());
  const [hangarStats, setHangarStats] = useState<HangarData>(() => loadHangarData());
  const [confirmClearStats, setConfirmClearStats] = useState(false);
  const [listening, setListening] = useState<{
    action: KeyboardAction;
    slot: BindingSlotKey;
  } | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previewAreaRef = useRef<HTMLDivElement | null>(null);
  const suppressNextClickUntilRef = useRef(0);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (open) {
      setStatsData(loadStats());
      setHangarStats(loadHangarData());
      setConfirmClearStats(false);
    }
  }, [open, activeTab]);

  // Sync key-capture state to parent so global Escape/mute hotkeys stand down while listening
  useEffect(() => {
    const active = open && listening !== null;
    onCaptureKeyChange?.(active);
    return () => {
      onCaptureKeyChange?.(false);
    };
  }, [listening, onCaptureKeyChange, open]);

  // Clear listening state when modal closes or switches away from keyboard tab
  useEffect(() => {
    if (!open || activeTab !== 'keyboard') {
      setListening(null);
    }
  }, [activeTab, open]);

  // Suppress the synthetic click that follows capturing Mouse0 on mousedown
  useEffect(() => {
    if (!open) return;
    const handleCaptureClick = (e: MouseEvent) => {
      if (Date.now() > suppressNextClickUntilRef.current) return;
      suppressNextClickUntilRef.current = 0;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    window.addEventListener('click', handleCaptureClick, true);
    return () => {
      window.removeEventListener('click', handleCaptureClick, true);
    };
  }, [open]);

  const applyBinding = useCallback(
    (action: KeyboardAction, slot: BindingSlotKey, code: string) => {
      const current = gameplaySettings.keyboardControls[action];
      const otherSlot: BindingSlotKey = slot === 'primary' ? 'secondary' : 'primary';
      const nextSlot: KeyBindingSlot = {
        ...current,
        [slot]: code,
        [otherSlot]: current[otherSlot] === code ? '' : current[otherSlot],
      };
      onGameplayChange({
        keyboardControls: {
          ...gameplaySettings.keyboardControls,
          [action]: nextSlot,
        },
      });
    },
    [gameplaySettings.keyboardControls, onGameplayChange]
  );

  // Capture next keyboard key or mouse button when a slot is listening
  useEffect(() => {
    if (!open || !listening) return;

    const handleCaptureKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.code === 'Escape') {
        setListening(null);
        return;
      }
      if (
        IGNORED_KEY_CODES.has(e.code) ||
        e.key === 'Meta' ||
        e.key === 'ContextMenu' ||
        e.key === 'Dead' ||
        e.key === 'Unidentified'
      ) {
        return;
      }
      applyBinding(listening.action, listening.slot, e.code);
      setListening(null);
    };

    const handleCaptureMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-capture-cancel="true"]')) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.button >= 0 && e.button <= 4) {
        if (e.button === 0) {
          suppressNextClickUntilRef.current = Date.now() + 1500;
        }
        applyBinding(listening.action, listening.slot, `Mouse${e.button}`);
        setListening(null);
      }
    };

    const handleCaptureContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    window.addEventListener('keydown', handleCaptureKeyDown, true);
    window.addEventListener('mousedown', handleCaptureMouseDown, true);
    window.addEventListener('contextmenu', handleCaptureContextMenu, true);

    return () => {
      window.removeEventListener('keydown', handleCaptureKeyDown, true);
      window.removeEventListener('mousedown', handleCaptureMouseDown, true);
      window.removeEventListener('contextmenu', handleCaptureContextMenu, true);
    };
  }, [applyBinding, listening, open]);

  const updateMarkerFromPointer = useCallback(
    (key: DraggableControlKey, clientX: number, clientY: number) => {
      const area = previewAreaRef.current;
      if (!area) return;
      const rect = area.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      let nx: number;
      let ny: number;
      if (rotated90) {
        nx = (clientY - rect.top) / rect.height;
        ny = 1 - (clientX - rect.left) / rect.width;
      } else {
        nx = (clientX - rect.left) / rect.width;
        ny = (clientY - rect.top) / rect.height;
      }

      const clamped = clampTouchPoint(nx, ny);
      onGameplayChange({
        mobileControls: {
          [key]: clamped,
        },
      });
    },
    [onGameplayChange, rotated90]
  );

  const handleMarkerPointerDown = (
    key: DraggableControlKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingMarker(key);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateMarkerFromPointer(key, e.clientX, e.clientY);
  };

  const handleMarkerPointerMove = (
    key: DraggableControlKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (draggingMarker !== key) return;
    e.preventDefault();
    updateMarkerFromPointer(key, e.clientX, e.clientY);
  };

  const handleMarkerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingMarker) return;
    setDraggingMarker(null);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  };

  const handleSelectTab = (tab: SettingsTab) => {
    if (tab !== activeTab) {
      onPlayTabSound?.();
      setActiveTab(tab);
    }
  };

  const handleResetControlsOnly = () => {
    setListening(null);
    onGameplayChange({
      mobileControls: cloneDefaultMobile(),
      keyboardControls: cloneDefaultKeyboard(),
    });
  };

  if (!open) return null;

  const { mobileControls, keyboardControls } = gameplaySettings;
  const stickDiameterPx = Math.round(34 * mobileControls.stickScale);
  const dashDiameterPx = Math.round(32 * mobileControls.dashScale);

  const modalScale = Math.max(0.85, Math.min(1.15, gameplaySettings.hudScale));
  const modalOpacity = gameplaySettings.hudOpacity;
  const modalMargin = gameplaySettings.hudMargin;
  const modalBackdropStyle: CSSProperties | undefined =
    modalMargin > 0 ? ({ '--hud-margin': `${modalMargin}px` } as CSSProperties) : undefined;
  const invScalePct = modalScale > 1 ? `${(100 / modalScale).toFixed(2)}%` : undefined;
  const modalPanelWrapperStyle: CSSProperties | undefined =
    modalOpacity < 1 || modalScale !== 1
      ? {
          ...(modalOpacity < 1 ? { opacity: modalOpacity } : {}),
          ...(modalScale !== 1
            ? {
                transform: `scale(${modalScale})`,
                transformOrigin: 'center center',
                ...(invScalePct ? { width: invScalePct, height: invScalePct } : {}),
              }
            : {}),
        }
      : undefined;

  return (
    <div
      ref={dialogRef}
      className="animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/82 pl-[calc(max(0.625rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.625rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.625rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.625rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={modalBackdropStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="flex h-full w-full items-center justify-center"
        style={modalPanelWrapperStyle}
      >
      <div className="animate-modal-panel flex max-h-[94%] w-full max-w-[660px] flex-col overflow-hidden rounded-lg border border-[#E8B84B]/40 bg-[#101B2D] shadow-2xl">
        {/* Compact Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E8B84B]/20 bg-[#0B1320]/65 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[#E8B84B]" aria-hidden="true" />
            <h2
              id="settings-modal-title"
              className="font-display text-sm sm:text-base font-semibold tracking-[0.16em] text-[#F4EFE6]"
            >
              {t('settings.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onHover}
            aria-label={t('common.closeSettings')}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E8B84B]/25 bg-[#0B1320]/80 text-[#F4EFE6]/80 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs: Geral | Celular | Teclado PC | Estatísticas */}
        <div
          role="tablist"
          aria-label={t('settings.tabsAria')}
          onKeyDown={(e) =>
            handleTabListKeyDown(
              e,
              ['general', 'mobile', 'keyboard', 'stats'] as const,
              activeTab,
              handleSelectTab
            )
          }
          className="grid shrink-0 grid-cols-4 gap-1 border-b border-[#E8B84B]/18 bg-[#0B1320]/45 px-3 sm:px-4 py-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'general'}
            tabIndex={activeTab === 'general' ? 0 : -1}
            onClick={() => handleSelectTab('general')}
            onMouseEnter={onHover}
            className={`inline-flex h-8 items-center justify-center gap-1 rounded-sm px-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] cursor-pointer ${
              activeTab === 'general'
                ? 'bg-[#E8B84B] text-[#0B1320]'
                : 'text-[#F4EFE6]/78 hover:bg-[#132035] hover:text-[#F4EFE6]'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('settings.tabGeneral')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mobile'}
            tabIndex={activeTab === 'mobile' ? 0 : -1}
            onClick={() => handleSelectTab('mobile')}
            onMouseEnter={onHover}
            className={`inline-flex h-8 items-center justify-center gap-1 rounded-sm px-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] cursor-pointer ${
              activeTab === 'mobile'
                ? 'bg-[#E8B84B] text-[#0B1320]'
                : 'text-[#F4EFE6]/78 hover:bg-[#132035] hover:text-[#F4EFE6]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('settings.tabMobile')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'keyboard'}
            tabIndex={activeTab === 'keyboard' ? 0 : -1}
            onClick={() => handleSelectTab('keyboard')}
            onMouseEnter={onHover}
            className={`inline-flex h-8 items-center justify-center gap-1 rounded-sm px-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] cursor-pointer ${
              activeTab === 'keyboard'
                ? 'bg-[#E8B84B] text-[#0B1320]'
                : 'text-[#F4EFE6]/78 hover:bg-[#132035] hover:text-[#F4EFE6]'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('settings.tabKeyboard')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stats'}
            tabIndex={activeTab === 'stats' ? 0 : -1}
            onClick={() => handleSelectTab('stats')}
            onMouseEnter={onHover}
            className={`inline-flex h-8 items-center justify-center gap-1 rounded-sm px-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] cursor-pointer ${
              activeTab === 'stats'
                ? 'bg-[#E8B84B] text-[#0B1320]'
                : 'text-[#F4EFE6]/78 hover:bg-[#132035] hover:text-[#F4EFE6]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('settings.tabStats')}</span>
          </button>
        </div>

        {/* Tab Panel Body */}
        {activeTab === 'general' && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5 sm:py-4">
            {/* Bilingual Language Selector (always visible at top of General tab, untouched by Reset Defaults) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-[#E8B84B]/20 bg-[#0B1320]/65 px-3 py-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#F4EFE6]">
                  {t('settings.languageLabel')}
                </div>
                <div className="text-[10px] leading-tight text-[#F4EFE6]/55">
                  {t('settings.languageSub')}
                </div>
              </div>
              <div
                role="group"
                aria-label="Idioma / Language"
                className="grid grid-cols-2 gap-1 rounded-sm border border-[#E8B84B]/25 bg-[#0B1320] p-0.5 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (lang !== 'pt') {
                      onPlayTabSound?.();
                      setLang('pt');
                    }
                  }}
                  onMouseEnter={onHover}
                  aria-pressed={lang === 'pt'}
                  className={`rounded-xs px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    lang === 'pt'
                      ? 'bg-[#E8B84B] text-[#0B1320]'
                      : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
                  }`}
                >
                  Português
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (lang !== 'en') {
                      onPlayTabSound?.();
                      setLang('en');
                    }
                  }}
                  onMouseEnter={onHover}
                  aria-pressed={lang === 'en'}
                  className={`rounded-xs px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#E8B84B] text-[#0B1320]'
                      : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Column 1: Audio Mixer */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E8B84B]/15 pb-1.5">
                  <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                    {t('settings.audioSection')}
                  </h3>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    onMouseEnter={onHover}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                      muted
                        ? 'border-[#E85D4A]/60 bg-[#E85D4A]/15 text-[#FF7B66]'
                        : 'border-[#E8B84B]/30 bg-[#0B1320]/80 text-[#F4EFE6]/85 hover:border-[#E8B84B]'
                    }`}
                  >
                    {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                    <span>{muted ? t('settings.muted') : t('settings.active')}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <SmoothSliderRow
                    id="audio-master"
                    label={t('settings.audioMaster')}
                    value={audioSettings.master}
                    rotated90={rotated90}
                    disabled={muted}
                    onChange={(master) => onAudioChange({ master })}
                  />
                  <SmoothSliderRow
                    id="audio-sfx"
                    label={t('settings.audioSfx')}
                    sublabel={t('settings.audioSfxSub')}
                    value={audioSettings.sfx}
                    rotated90={rotated90}
                    disabled={muted}
                    onChange={(sfx) => onAudioChange({ sfx })}
                    onTest={onTestSfx}
                    testLabel={t('common.test')}
                  />
                  <SmoothSliderRow
                    id="audio-voice"
                    label={t('settings.audioVoice')}
                    sublabel={t('settings.audioVoiceSub')}
                    value={audioSettings.voice}
                    rotated90={rotated90}
                    disabled={muted}
                    onChange={(voice) => onAudioChange({ voice })}
                    onTest={onTestVoice}
                    testLabel={t('common.test')}
                  />
                  <SmoothSliderRow
                    id="audio-ui"
                    label={t('settings.audioUi')}
                    sublabel={t('settings.audioUiSub')}
                    value={audioSettings.ui}
                    rotated90={rotated90}
                    disabled={muted}
                    onChange={(ui) => onAudioChange({ ui })}
                  />
                  <SmoothSliderRow
                    id="audio-music"
                    label={t('settings.audioMusic')}
                    sublabel={t('settings.audioMusicSub')}
                    value={audioSettings.music}
                    rotated90={rotated90}
                    disabled={muted}
                    onChange={(music) => onAudioChange({ music })}
                  />
                  <ToggleRow
                    label={t('settings.monoAudio')}
                    sublabel={t('settings.monoAudioSub')}
                    checked={audioSettings.monoAudio}
                    onToggle={() => onAudioChange({ monoAudio: !audioSettings.monoAudio })}
                  />
                </div>
              </section>

              {/* Column 2: Gameplay & Visual */}
              <section className="space-y-2.5">
                <div className="border-b border-[#E8B84B]/15 pb-1.5">
                  <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                    {t('settings.gameplaySection')}
                  </h3>
                </div>

                <div className="space-y-2.5">
                  <SmoothSliderRow
                    id="gameplay-shake"
                    label={t('settings.shake')}
                    sublabel={t('settings.shakeSub')}
                    value={gameplaySettings.screenShake}
                    rotated90={rotated90}
                    onChange={(screenShake) => onGameplayChange({ screenShake })}
                  />

                  <SmoothSliderRow
                    id="gameplay-hud-scale"
                    label={t('settings.hudScale')}
                    sublabel={t('settings.hudScaleSub')}
                    value={gameplaySettings.hudScale}
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    rotated90={rotated90}
                    onChange={(hudScale) => onGameplayChange({ hudScale })}
                  />

                  <SmoothSliderRow
                    id="gameplay-hud-opacity"
                    label={t('settings.hudOpacity')}
                    sublabel={t('settings.hudOpacitySub')}
                    value={gameplaySettings.hudOpacity}
                    min={0.4}
                    max={1}
                    step={0.05}
                    rotated90={rotated90}
                    onChange={(hudOpacity) => onGameplayChange({ hudOpacity })}
                  />

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#F4EFE6]">
                        {t('settings.hudMode')}
                      </span>
                      <span className="text-[10px] text-[#F4EFE6]/50 truncate">
                        {t('settings.hudModeSub')}
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label={t('settings.hudMode')}
                      className="grid grid-cols-3 gap-1.5"
                    >
                      {(
                        [
                          { value: 'full', labelKey: 'settings.hudModeFull' },
                          { value: 'compact', labelKey: 'settings.hudModeCompact' },
                          { value: 'minimal', labelKey: 'settings.hudModeMinimal' },
                        ] as Array<{ value: HudMode; labelKey: TranslationKey }>
                      ).map((opt) => {
                        const selected = gameplaySettings.hudMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              if (!selected) {
                                onGameplayChange({ hudMode: opt.value });
                              }
                            }}
                            onMouseEnter={onHover}
                            className={`flex min-h-[34px] items-center justify-center rounded-md border px-2 py-1 text-center text-xs font-semibold transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                                : 'border-[#E8B84B]/22 bg-[#0B1320]/70 text-[#F4EFE6]/80 hover:border-[#E8B84B]/55 hover:text-[#F4EFE6]'
                            }`}
                          >
                            {t(opt.labelKey)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <SmoothSliderRow
                    id="gameplay-hud-margin"
                    label={t('settings.hudMargin')}
                    sublabel={t('settings.hudMarginSub')}
                    value={gameplaySettings.hudMargin}
                    min={0}
                    max={32}
                    step={2}
                    formatValue={(val) => `${Math.round(val)}px`}
                    rotated90={rotated90}
                    onChange={(hudMargin) => onGameplayChange({ hudMargin })}
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onPlayTabSound?.();
                        onGameplayChange({
                          hudScale: DEFAULT_GAMEPLAY_SETTINGS.hudScale,
                          hudOpacity: DEFAULT_GAMEPLAY_SETTINGS.hudOpacity,
                          hudMode: DEFAULT_GAMEPLAY_SETTINGS.hudMode,
                          hudMargin: DEFAULT_GAMEPLAY_SETTINGS.hudMargin,
                        });
                      }}
                      onMouseEnter={onHover}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E8B84B]/30 bg-[#0B1320]/80 px-2 py-1 text-[10px] font-medium text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#132035] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t('settings.hudReset')}</span>
                    </button>
                  </div>

                  <ToggleRow
                    label={t('settings.offscreen')}
                    sublabel={t('settings.offscreenSub')}
                    checked={gameplaySettings.offscreenIndicators}
                    onToggle={() =>
                      onGameplayChange({
                        offscreenIndicators: !gameplaySettings.offscreenIndicators,
                      })
                    }
                  />

                  <ToggleRow
                    label={t('settings.cockpitFx')}
                    sublabel={t('settings.cockpitFxSub')}
                    checked={gameplaySettings.cockpitDamageFx}
                    onToggle={() =>
                      onGameplayChange({ cockpitDamageFx: !gameplaySettings.cockpitDamageFx })
                    }
                  />

                  <ToggleRow
                    label={t('settings.tutorial')}
                    sublabel={t('settings.tutorialSub')}
                    checked={tutorialEnabled}
                    onToggle={onToggleTutorialEnabled}
                  />
                </div>
              </section>
            </div>

            {/* Accessibility Section */}
            <section className="space-y-2.5 border-t border-[#E8B84B]/18 pt-3.5">
              <div className="border-b border-[#E8B84B]/15 pb-1.5">
                <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                  {t('settings.accessibilitySection')}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ToggleRow
                  label={t('settings.reducedFlashes')}
                  sublabel={t('settings.reducedFlashesSub')}
                  checked={gameplaySettings.reducedFlashes}
                  onToggle={() =>
                    onGameplayChange({ reducedFlashes: !gameplaySettings.reducedFlashes })
                  }
                />
                <ToggleRow
                  label={t('settings.highContrastCombat')}
                  sublabel={t('settings.highContrastCombatSub')}
                  checked={gameplaySettings.highContrastCombat}
                  onToggle={() =>
                    onGameplayChange({
                      highContrastCombat: !gameplaySettings.highContrastCombat,
                    })
                  }
                />
                <ToggleRow
                  label={t('settings.visualCaptions')}
                  sublabel={t('settings.visualCaptionsSub')}
                  checked={gameplaySettings.visualCaptions}
                  onToggle={() =>
                    onGameplayChange({ visualCaptions: !gameplaySettings.visualCaptions })
                  }
                />
                <ToggleRow
                  label={t('settings.haptics')}
                  sublabel={t('settings.hapticsSub')}
                  checked={gameplaySettings.hapticsEnabled}
                  onToggle={() =>
                    onGameplayChange({ hapticsEnabled: !gameplaySettings.hapticsEnabled })
                  }
                />
              </div>
            </section>

            {/* Performance & Graphics Section */}
            <section className="space-y-3 border-t border-[#E8B84B]/18 pt-3.5">
              <div className="border-b border-[#E8B84B]/15 pb-1.5">
                <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                  {t('settings.performanceSection')}
                </h3>
              </div>

              {/* Graphics Quality */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#F4EFE6]">
                    {t('settings.quality')}
                  </span>
                  <span className="text-[10px] text-[#F4EFE6]/50 truncate">
                    {t('settings.qualitySub')}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label={t('settings.quality')}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
                >
                  {(
                    [
                      { value: 'auto', labelKey: 'settings.qualityAuto' },
                      { value: 'high', labelKey: 'settings.qualityHigh' },
                      { value: 'medium', labelKey: 'settings.qualityMedium' },
                      {
                        value: 'low',
                        labelKey: 'settings.qualityLow',
                        sublabelKey: 'settings.qualityLowSub',
                      },
                    ] as Array<{
                      value: GraphicsQuality;
                      labelKey: TranslationKey;
                      sublabelKey?: TranslationKey;
                    }>
                  ).map((opt) => {
                    const selected = gameplaySettings.graphics.quality === opt.value;
                    const autoCurrentLabel =
                      opt.value === 'auto' && gameplaySettings.graphics.quality === 'auto'
                        ? t('settings.qualityAutoCurrent', {
                            level: t(`quality.short.${effectiveQuality}`),
                          })
                        : null;
                    const sublabelText =
                      autoCurrentLabel ?? (opt.sublabelKey ? t(opt.sublabelKey) : null);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          if (!selected) {
                            onGameplayChange({ graphics: { quality: opt.value } });
                          }
                        }}
                        onMouseEnter={onHover}
                        className={`flex min-h-[38px] flex-col items-center justify-center rounded-md border px-2 py-1 text-center transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                            : 'border-[#E8B84B]/22 bg-[#0B1320]/70 text-[#F4EFE6]/80 hover:border-[#E8B84B]/55 hover:text-[#F4EFE6]'
                        }`}
                      >
                        <span className="text-xs font-semibold leading-tight">
                          {t(opt.labelKey)}
                        </span>
                        {sublabelText && (
                          <span
                            className={`text-[9px] leading-tight ${
                              selected ? 'text-[#0B1320]/80 font-medium' : 'text-[#F4EFE6]/50'
                            }`}
                          >
                            {sublabelText}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* FPS Limit & Show FPS Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[#F4EFE6]">
                      {t('settings.fpsLimit')}
                    </span>
                    <span className="text-[10px] text-[#F4EFE6]/50 truncate">
                      {t('settings.fpsLimitSub')}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label={t('settings.fpsLimit')}
                    className="grid grid-cols-3 gap-1 rounded-md border border-[#E8B84B]/22 bg-[#0B1320]/70 p-1"
                  >
                    {(
                      [
                        { value: 0, label: t('settings.fpsAuto') },
                        { value: 60, label: '60' },
                        { value: 30, label: '30' },
                      ] as Array<{ value: FpsLimit; label: string }>
                    ).map((opt) => {
                      const selected = gameplaySettings.graphics.fpsLimit === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            if (!selected) {
                              onGameplayChange({ graphics: { fpsLimit: opt.value } });
                            }
                          }}
                          onMouseEnter={onHover}
                          className={`h-8 rounded-xs text-xs font-semibold transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#E8B84B] text-[#0B1320]'
                              : 'text-[#F4EFE6]/75 hover:text-[#F4EFE6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ToggleRow
                  label={t('settings.showFps')}
                  sublabel={t('settings.showFpsSub')}
                  checked={gameplaySettings.graphics.showFps}
                  onToggle={() =>
                    onGameplayChange({
                      graphics: { showFps: !gameplaySettings.graphics.showFps },
                    })
                  }
                />
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenBenchmark}
                  onMouseEnter={onHover}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-[#E8B84B]/35 bg-[#132035] px-3.5 py-2.5 text-left transition-colors hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Gauge className="h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F4EFE6] truncate">
                        {t('settings.benchmarkBtn')}
                      </div>
                      <div className="text-[10px] text-[#F4EFE6]/60 truncate">
                        {t('settings.benchmarkSub')}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#E8B84B] whitespace-nowrap">
                    {t('bench.start')} ›
                  </span>
                </button>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'mobile' && (
          <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-[#F4EFE6]/70">{t('mobile.hint')}</p>
              <button
                type="button"
                onClick={handleResetControlsOnly}
                onMouseEnter={onHover}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E8B84B]/30 bg-[#0B1320]/80 px-2 py-1 text-[10px] font-medium text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#132035] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t('common.resetDefaults')}</span>
              </button>
            </div>

            {/* Interactive Mini-Screen Layout Editor */}
            <div
              ref={previewAreaRef}
              className="relative mx-auto aspect-[16/9] w-full max-w-[460px] overflow-hidden rounded-md border border-[#E8B84B]/35 bg-[#0B1320] shadow-inner touch-none select-none"
            >
              {/* Subtle reference grid & top HUD exclusion zone */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[15%] border-b border-dashed border-[#E8B84B]/20 bg-[#132035]/45 flex items-center justify-between px-3 text-[9px] font-mono tracking-wider text-[#F4EFE6]/35"
              >
                <span>{t('mobile.hudScore')}</span>
                <span>{t('mobile.hudWaveOverdrive')}</span>
                <span>{t('mobile.hudShields')}</span>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[15%] left-1/2 w-px border-l border-dashed border-[#F4EFE6]/10"
              />

              {/* Draggable Marker: Mover */}
              <div
                role="button"
                tabIndex={0}
                aria-label={t('mobile.moveAria')}
                onPointerDown={(e) => handleMarkerPointerDown('movePos', e)}
                onPointerMove={(e) => handleMarkerPointerMove('movePos', e)}
                onPointerUp={handleMarkerPointerUp}
                onPointerCancel={handleMarkerPointerUp}
                style={{
                  left: `${mobileControls.movePos.x * 100}%`,
                  top: `${mobileControls.movePos.y * 100}%`,
                  width: `${stickDiameterPx}px`,
                  height: `${stickDiameterPx}px`,
                  opacity: Math.max(0.45, mobileControls.opacity),
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-[#E8B84B] bg-[#E8B84B]/18 text-[#F4EFE6] shadow-md touch-none select-none cursor-grab active:cursor-grabbing ${
                  draggingMarker === 'movePos' ? 'ring-2 ring-[#F4EFE6]/60 scale-105' : ''
                }`}
              >
                <Move className="h-3.5 w-3.5 text-[#E8B84B]" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-4 whitespace-nowrap rounded bg-[#0B1320]/90 px-1 text-[9px] font-semibold tracking-wide text-[#E8B84B]">
                  {t('mobile.moveLabel')}
                </span>
              </div>

              {/* Draggable Marker: Mirar */}
              <div
                role="button"
                tabIndex={0}
                aria-label={t('mobile.aimAria')}
                onPointerDown={(e) => handleMarkerPointerDown('aimPos', e)}
                onPointerMove={(e) => handleMarkerPointerMove('aimPos', e)}
                onPointerUp={handleMarkerPointerUp}
                onPointerCancel={handleMarkerPointerUp}
                style={{
                  left: `${mobileControls.aimPos.x * 100}%`,
                  top: `${mobileControls.aimPos.y * 100}%`,
                  width: `${stickDiameterPx}px`,
                  height: `${stickDiameterPx}px`,
                  opacity: Math.max(0.45, mobileControls.opacity),
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-[#E85D4A] bg-[#E85D4A]/18 text-[#F4EFE6] shadow-md touch-none select-none cursor-grab active:cursor-grabbing ${
                  draggingMarker === 'aimPos' ? 'ring-2 ring-[#F4EFE6]/60 scale-105' : ''
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#E85D4A]" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-4 whitespace-nowrap rounded bg-[#0B1320]/90 px-1 text-[9px] font-semibold tracking-wide text-[#FF7B66]">
                  {t('mobile.aimLabel')}
                </span>
              </div>

              {/* Draggable Marker: Impulso */}
              <div
                role="button"
                tabIndex={0}
                aria-label={t('mobile.dashAria')}
                onPointerDown={(e) => handleMarkerPointerDown('dashPos', e)}
                onPointerMove={(e) => handleMarkerPointerMove('dashPos', e)}
                onPointerUp={handleMarkerPointerUp}
                onPointerCancel={handleMarkerPointerUp}
                style={{
                  left: `${mobileControls.dashPos.x * 100}%`,
                  top: `${mobileControls.dashPos.y * 100}%`,
                  width: `${dashDiameterPx}px`,
                  height: `${dashDiameterPx}px`,
                  opacity: Math.max(0.45, mobileControls.opacity),
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-[#3EC1B0] bg-[#132035]/90 text-[#E8B84B] shadow-md touch-none select-none cursor-grab active:cursor-grabbing ${
                  draggingMarker === 'dashPos' ? 'ring-2 ring-[#F4EFE6]/60 scale-105' : ''
                }`}
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-4 whitespace-nowrap rounded bg-[#0B1320]/90 px-1 text-[9px] font-semibold tracking-wide text-[#3EC1B0]">
                  {t('mobile.dashLabel')}
                </span>
              </div>

              {/* Draggable Marker: Habilidade */}
              <div
                role="button"
                tabIndex={0}
                aria-label={t('mobile.abilityAria')}
                onPointerDown={(e) => handleMarkerPointerDown('abilityPos', e)}
                onPointerMove={(e) => handleMarkerPointerMove('abilityPos', e)}
                onPointerUp={handleMarkerPointerUp}
                onPointerCancel={handleMarkerPointerUp}
                style={{
                  left: `${mobileControls.abilityPos.x * 100}%`,
                  top: `${mobileControls.abilityPos.y * 100}%`,
                  width: `${dashDiameterPx}px`,
                  height: `${dashDiameterPx}px`,
                  opacity: Math.max(0.45, mobileControls.opacity),
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-[#E888FF] bg-[#241335]/90 text-[#E888FF] shadow-md touch-none select-none cursor-grab active:cursor-grabbing ${
                  draggingMarker === 'abilityPos' ? 'ring-2 ring-[#F4EFE6]/60 scale-105' : ''
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-4 whitespace-nowrap rounded bg-[#0B1320]/90 px-1 text-[9px] font-semibold tracking-wide text-[#E888FF]">
                  {t('mobile.abilityLabel')}
                </span>
              </div>
            </div>

            {/* Sliders & Fixed Sticks Switch */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <SmoothSliderRow
                id="mobile-stick-scale"
                label={t('mobile.stickSize')}
                sublabel={t('mobile.stickSizeSub', { px: Math.round(56 * mobileControls.stickScale) })}
                value={mobileControls.stickScale}
                min={0.65}
                max={1.45}
                rotated90={rotated90}
                onChange={(stickScale) => onGameplayChange({ mobileControls: { stickScale } })}
              />

              <SmoothSliderRow
                id="mobile-dash-scale"
                label={t('mobile.dashSize')}
                sublabel={t('mobile.dashSizeSub', { px: Math.round(64 * mobileControls.dashScale) })}
                value={mobileControls.dashScale}
                min={0.75}
                max={1.45}
                rotated90={rotated90}
                onChange={(dashScale) => onGameplayChange({ mobileControls: { dashScale } })}
              />

              <SmoothSliderRow
                id="mobile-opacity"
                label={t('mobile.opacity')}
                sublabel={t('mobile.opacitySub')}
                value={mobileControls.opacity}
                min={0.35}
                max={1}
                rotated90={rotated90}
                onChange={(opacity) => onGameplayChange({ mobileControls: { opacity } })}
              />

              <div className="flex items-end">
                <ToggleRow
                  label={t('mobile.fixedSticks')}
                  sublabel={t('mobile.fixedSticksSub')}
                  checked={mobileControls.fixedSticks}
                  onToggle={() =>
                    onGameplayChange({
                      mobileControls: { fixedSticks: !mobileControls.fixedSticks },
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'keyboard' && (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[#F4EFE6]/70">
                {listening ? t('kb.listeningHint') : t('kb.defaultHint')}
              </p>
              <div className="flex items-center gap-2">
                {listening && (
                  <button
                    type="button"
                    data-capture-cancel="true"
                    onClick={() => setListening(null)}
                    className="inline-flex items-center rounded border border-[#E85D4A]/60 bg-[#E85D4A]/15 px-2.5 py-1 text-[10px] font-semibold text-[#FF7B66] transition-colors hover:bg-[#E85D4A]/25 cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetControlsOnly}
                  onMouseEnter={onHover}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E8B84B]/30 bg-[#0B1320]/80 px-2 py-1 text-[10px] font-medium text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#132035] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t('common.resetDefaults')}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {KEYBOARD_ACTION_KEYS.map(({ action, labelKey }) => {
                const actionLabel = t(labelKey);
                const slot = keyboardControls[action];
                const isPrimaryListening =
                  listening?.action === action && listening.slot === 'primary';
                const isSecondaryListening =
                  listening?.action === action && listening.slot === 'secondary';

                return (
                  <div
                    key={action}
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/65 px-2.5 py-1.5"
                  >
                    <span className="text-xs font-medium text-[#F4EFE6] truncate">
                      {actionLabel}
                    </span>

                    {/* Primary Slot */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayTabSound?.();
                          setListening({ action, slot: 'primary' });
                        }}
                        onMouseEnter={onHover}
                        className={`min-w-[84px] sm:min-w-[96px] rounded border px-2 py-1 text-center font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                          isPrimaryListening
                            ? 'border-[#E8B84B] bg-[#E8B84B]/20 text-[#E8B84B] animate-pulse'
                            : slot.primary
                              ? 'border-[#E8B84B]/35 bg-[#132035] text-[#F4EFE6] hover:border-[#E8B84B]'
                              : 'border-[#F4EFE6]/15 bg-[#0B1320] text-[#F4EFE6]/45 hover:border-[#E8B84B]/50'
                        }`}
                      >
                        {isPrimaryListening
                          ? t('kb.pressPrompt')
                          : formatKeyCode(slot.primary, lang)}
                      </button>
                      <button
                        type="button"
                        disabled={!slot.primary}
                        onClick={() => applyBinding(action, 'primary', '')}
                        aria-label={t('kb.clearPrimaryAria', { action: actionLabel })}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[#E8B84B]/15 bg-[#0B1320]/80 text-[#F4EFE6]/50 transition-colors hover:border-[#E85D4A]/60 hover:text-[#FF7B66] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Secondary Slot */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayTabSound?.();
                          setListening({ action, slot: 'secondary' });
                        }}
                        onMouseEnter={onHover}
                        className={`min-w-[84px] sm:min-w-[96px] rounded border px-2 py-1 text-center font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                          isSecondaryListening
                            ? 'border-[#E8B84B] bg-[#E8B84B]/20 text-[#E8B84B] animate-pulse'
                            : slot.secondary
                              ? 'border-[#E8B84B]/35 bg-[#132035] text-[#F4EFE6] hover:border-[#E8B84B]'
                              : 'border-[#F4EFE6]/15 bg-[#0B1320] text-[#F4EFE6]/45 hover:border-[#E8B84B]/50'
                        }`}
                      >
                        {isSecondaryListening
                          ? t('kb.pressPrompt')
                          : formatKeyCode(slot.secondary, lang)}
                      </button>
                      <button
                        type="button"
                        disabled={!slot.secondary}
                        onClick={() => applyBinding(action, 'secondary', '')}
                        aria-label={t('kb.clearSecondaryAria', { action: actionLabel })}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[#E8B84B]/15 bg-[#0B1320]/80 text-[#F4EFE6]/50 transition-colors hover:border-[#E85D4A]/60 hover:text-[#FF7B66] disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5 sm:py-4">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#E8B84B]/15 pb-1.5">
                <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                  {t('stats.title')}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: t('stats.gamesPlayed'), value: statsData.gamesPlayed.toLocaleString(numberLocale) },
                  { label: t('stats.totalTime'), value: formatDurationCompact(statsData.totalTimeSec) },
                  { label: t('stats.bestWave'), value: statsData.bestWave > 0 ? String(statsData.bestWave) : '—' },
                  { label: t('stats.bestScore'), value: statsData.bestScore.toLocaleString(numberLocale) },
                  { label: t('stats.totalKills'), value: statsData.totalKills.toLocaleString(numberLocale) },
                  { label: t('stats.bossesDefeated'), value: statsData.totalBossesDefeated.toLocaleString(numberLocale) },
                  { label: t('stats.bestCombo'), value: statsData.bestCombo > 0 ? `x${statsData.bestCombo}` : '—' },
                  { label: t('stats.bestAccuracy'), value: statsData.bestAccuracyPct > 0 ? `${statsData.bestAccuracyPct}%` : '—' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/70 px-2.5 py-2"
                  >
                    <div className="text-[10px] text-[#F4EFE6]/55 truncate">{item.label}</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#F4EFE6] tabular-nums">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/60 px-3 py-2 text-[11px] font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#F4EFE6]/55 font-sans">{t('stats.cardsByRarity')}:</span>
                  <span className="text-[#E6D4A6]">
                    ● {statsData.upgradesByRarity.common}
                  </span>
                  <span className="text-[#7AE4FF]">
                    ◆ {statsData.upgradesByRarity.rare}
                  </span>
                  <span className="text-[#FFC978]">
                    ★ {statsData.upgradesByRarity.legendary}
                  </span>
                </div>
                <span className="text-[#F4EFE6]/70">
                  {t('stats.rerollsUsed')}:{' '}
                  <strong className="text-[#7AE4FF]">{statsData.totalRerollsUsed}</strong>
                </span>
              </div>

              <div className="rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/60 px-3 py-2 text-xs">
                <span className="text-[#F4EFE6]/55">{t('stats.lastRun')}: </span>
                {statsData.lastRun ? (
                  <span className="font-mono font-medium text-[#7AE4FF] tabular-nums">
                    {t('stats.lastRunValue', {
                      wave: statsData.lastRun.wave,
                      score: statsData.lastRun.score.toLocaleString(numberLocale),
                      kills: statsData.lastRun.kills.toLocaleString(numberLocale),
                      time: formatDurationCompact(statsData.lastRun.timeSec),
                    })}
                  </span>
                ) : (
                  <span className="text-[#F4EFE6]/50">{t('stats.empty')}</span>
                )}
              </div>

              <div className="rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/60 px-3 py-2">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8B84B]/80">
                  {t('stats.bestWaveByShip')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SHIP_IDS.map((shipId) => {
                    const best = hangarStats.bestWaveByShip[shipId];
                    return (
                      <div
                        key={shipId}
                        className="rounded border border-[#F4EFE6]/10 bg-[#101B2D]/70 px-2 py-1.5"
                      >
                        <div className="text-[10px] font-medium text-[#F4EFE6]/70 truncate">
                          {t(`ship.${shipId}.name` as TranslationKey)}
                        </div>
                        <div className="font-mono text-xs font-semibold text-[#7AE4FF] tabular-nums">
                          {best && best > 0 ? t('hud.wave', { wave: best }) : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#E8B84B]/15 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-[#E8B84B]" aria-hidden="true" />
                  <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                    {t('ach.sectionTitle')}
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#7AE4FF] tabular-nums">
                  {t('ach.progress', {
                    unlocked: ACHIEVEMENT_IDS.filter((id) => statsData.achievements[id] !== null).length,
                    total: ACHIEVEMENT_IDS.length,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {ACHIEVEMENT_IDS.map((id) => {
                  const unlocked = statsData.achievements[id] !== null;
                  const nameKey = `ach.${id}.name` as TranslationKey;
                  const descKey = `ach.${id}.desc` as TranslationKey;
                  return (
                    <div
                      key={id}
                      className={`flex items-start gap-2.5 rounded-md border px-2.5 py-2 ${
                        unlocked
                          ? 'border-[#E8B84B]/45 bg-[#E8B84B]/10'
                          : 'border-[#F4EFE6]/12 bg-[#0B1320]/50 opacity-60'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${
                          unlocked
                            ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                            : 'border-[#F4EFE6]/25 bg-transparent text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F4EFE6] truncate">
                          {t(nameKey)}
                        </div>
                        <div className="text-[10px] leading-tight text-[#F4EFE6]/60">
                          {t(descKey)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Best by Ship */}
            <section className="space-y-2 border-t border-[#E8B84B]/15 pt-3">
              <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                {t('stats.bestByShipTitle')}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SHIP_IDS.map((sid) => {
                  const rec = statsData.bestByShip?.[sid];
                  return (
                    <div
                      key={sid}
                      className="rounded-md border border-[#E8B84B]/18 bg-[#0B1320]/65 px-2.5 py-2"
                    >
                      <div className="text-[11px] font-semibold text-[#F6DC93] truncate">
                        {t(`ship.${sid}.name`)}
                      </div>
                      {rec ? (
                        <div className="mt-0.5 font-mono text-[10px] text-[#F4EFE6]/82 tabular-nums">
                          <div>{rec.score.toLocaleString()}</div>
                          <div className="text-[#7AE4FF]">W{rec.wave} · {rec.kills}</div>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-[10px] text-[#F4EFE6]/45">—</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent 5 Runs History */}
            <section className="space-y-2 border-t border-[#E8B84B]/15 pt-3">
              <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                {t('stats.recentRunsTitle')}
              </h3>
              {statsData.recentRuns && statsData.recentRuns.length > 0 ? (
                <div className="space-y-1.5">
                  {statsData.recentRuns.map((run, idx) => (
                    <div
                      key={`${run.finishedAt}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#E8B84B]/15 bg-[#0B1320]/60 px-2.5 py-1.5 font-mono text-[11px] tabular-nums"
                    >
                      <span className="text-[#F6DC93] font-semibold truncate">
                        {run.shipId ? t(`ship.${run.shipId}.name`) : 'Solaris'}
                      </span>
                      <span className="text-[#F4EFE6]">
                        {run.score.toLocaleString()}
                      </span>
                      <span className="text-[#7AE4FF]">W{run.wave}</span>
                      <span className="text-[#F4EFE6]/72">
                        {run.kills} · {formatDurationCompact(run.timeSec)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#F4EFE6]/55">{t('stats.noRunsYet')}</p>
              )}
            </section>

            {/* Clear stats action with inline confirmation */}
            <div className="border-t border-[#E8B84B]/15 pt-3">
              {!confirmClearStats ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearStats(true)}
                  onMouseEnter={onHover}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#E85D4A]/40 bg-[#0B1320]/70 px-4 text-xs font-medium text-[#FF9B8A] transition-colors hover:border-[#E85D4A] hover:bg-[#E85D4A]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D4A] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('stats.clearBtn')}</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-[#E85D4A]/55 bg-[#E85D4A]/12 px-3 py-2.5">
                  <span className="text-xs text-[#F4EFE6]">{t('stats.confirmClearTitle')}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearStats(false)}
                      className="inline-flex min-h-[44px] items-center rounded-md border border-[#E8B84B]/25 bg-[#0B1320] px-3 text-xs font-medium text-[#F4EFE6] hover:border-[#E8B84B] cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearStats();
                        setStatsData(loadStats());
                        setConfirmClearStats(false);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-md bg-[#E85D4A] px-3.5 text-xs font-semibold text-[#0B1320] hover:bg-[#FF7B66] cursor-pointer"
                    >
                      {t('stats.confirmClearYes')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Compact Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E8B84B]/20 bg-[#0B1320]/65 px-4 py-2.5">
          <button
            type="button"
            onClick={onResetDefaults}
            onMouseEnter={onHover}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E8B84B]/25 bg-transparent px-3 text-[11px] font-medium text-[#F4EFE6]/75 transition-colors hover:border-[#E8B84B]/60 hover:text-[#F4EFE6] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('common.resetDefaults')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onHover}
            className="inline-flex h-8 items-center justify-center rounded-md bg-[#E8B84B] px-5 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] cursor-pointer"
          >
            {t('common.done')}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
