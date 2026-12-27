import { memo } from 'react';
import { Pause, Play, Settings, Shield, Sparkles, Zap } from 'lucide-react';
import {
  BossKind,
  HudMode,
  ShieldColorId,
  ShipId,
  TouchPoint,
  UPGRADE_CATALOG,
  UpgradeId,
  isMainBossKind,
} from '../game/types';
import { DEFAULT_SHIELD_COLOR_ID, SHIELD_COLOR_DEFS } from '../game/hangar';
import { TranslationKey, useI18n } from '../i18n';
import type { AbilityKind } from '../game/abilities';
import { UPGRADE_VISUALS } from './upgradeVisuals';

const numberFormatCache = new Map<string, Intl.NumberFormat>();

function formatScoreNumber(value: number, locale: string): string {
  let fmt = numberFormatCache.get(locale);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale);
    numberFormatCache.set(locale, fmt);
  }
  return fmt.format(value);
}

interface ScoreComboHudProps {
  score: number;
  combo: number;
  comboTimerRatio: number;
  highScore: number;
  wave?: number;
  hudScale: number;
  hudOpacity?: number;
  hudMode?: HudMode;
}

export const ScoreComboHud = memo(function ScoreComboHud({
  score,
  combo,
  comboTimerRatio,
  highScore,
  wave,
  hudScale,
  hudOpacity = 1,
  hudMode = 'full',
}: ScoreComboHudProps) {
  const { numberLocale, t } = useI18n();
  const rootStyle = hudOpacity < 1 ? { zoom: hudScale, opacity: hudOpacity } : { zoom: hudScale };

  if (hudMode === 'minimal') {
    return (
      <div
        className="justify-self-start flex flex-col gap-0.5 min-w-0 max-w-full"
        style={rootStyle}
      >
        <span className="font-mono text-sm sm:text-base font-semibold tracking-tight text-[#F4EFE6] tabular-nums truncate">
          {formatScoreNumber(score, numberLocale)}
        </span>
        {wave !== undefined && (
          <span className="font-display text-[10px] sm:text-[11px] tracking-wide text-[#E8B84B] whitespace-nowrap">
            {t('hud.wave', { wave })}
          </span>
        )}
      </div>
    );
  }

  const comboTextClass =
    combo >= 8
      ? 'text-[#FF7B66] text-sm sm:text-base font-bold'
      : combo >= 4
        ? 'text-[#F5A623] text-xs sm:text-sm font-bold'
        : 'text-[#E8B84B] text-xs sm:text-sm font-semibold';
  const comboBarClass =
    combo >= 8 ? 'bg-[#FF7B66]' : combo >= 4 ? 'bg-[#F5A623]' : 'bg-[#E8B84B]';

  return (
    <div
      className="justify-self-start flex flex-col gap-1 min-w-0 max-w-full"
      style={rootStyle}
    >
      <div className="flex items-baseline gap-2 sm:gap-3 min-w-0 max-w-full">
        <span className="font-mono text-xl sm:text-3xl font-semibold tracking-tight text-[#F4EFE6] tabular-nums truncate">
          {formatScoreNumber(score, numberLocale)}
        </span>
        {combo > 1 && (
          <span
            key={combo}
            className={`animate-combo-pop inline-block origin-left shrink-0 font-mono tabular-nums ${comboTextClass}`}
          >
            x{combo}
          </span>
        )}
      </div>

      <div className="h-0.5 w-20 sm:w-28 max-w-full overflow-hidden bg-[#F4EFE6]/10">
        <div
          className={`h-full origin-left transition-transform duration-75 ${comboBarClass}`}
          style={{ transform: `scaleX(${comboTimerRatio})` }}
        />
      </div>

      {hudMode === 'full' && highScore > 0 && (
        <div className="hidden sm:block max-w-full truncate text-xs text-[#F4EFE6]/55 tabular-nums">
          {t('title.highScore')} {formatScoreNumber(highScore, numberLocale)}
        </div>
      )}
    </div>
  );
});

interface WaveOverdriveHudProps {
  wave: number;
  overdriveActive: boolean;
  overdriveRatio: number;
  warningActive: boolean;
  shipId?: ShipId;
  hudScale: number;
  hudOpacity?: number;
  hudMode?: HudMode;
}

export const WaveOverdriveHud = memo(function WaveOverdriveHud({
  wave,
  overdriveActive,
  overdriveRatio,
  warningActive,
  shipId,
  hudScale,
  hudOpacity = 1,
  hudMode = 'full',
}: WaveOverdriveHudProps) {
  const { t } = useI18n();
  const infoOpacityStyle = hudOpacity < 1 ? { opacity: hudOpacity } : undefined;
  return (
    <div
      className="justify-self-center flex flex-col items-center gap-1 sm:gap-1.5 min-w-0 max-w-full"
      style={{ zoom: hudScale }}
    >
      <div
        className="flex flex-col items-center gap-1 sm:gap-1.5 min-w-0 max-w-full"
        style={infoOpacityStyle}
      >
        {hudMode !== 'minimal' && (
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 max-w-full min-w-0 text-[11px] sm:text-xs font-medium tracking-wide text-[#F4EFE6]/85 whitespace-nowrap">
            <span className="shrink-0 font-display text-xs sm:text-sm text-[#E8B84B]">
              {t('hud.wave', { wave })}
            </span>
            {hudMode === 'full' && shipId && (
              <>
                <span aria-hidden="true" className="hidden md:inline shrink-0 text-[#E8B84B]/40">
                  ·
                </span>
                <span className="hidden md:inline shrink-0 font-mono text-[10px] tracking-[0.1em] text-[#7AE4FF]/85">
                  {t(`ship.${shipId}.name` as TranslationKey)}
                </span>
              </>
            )}
            {hudMode === 'full' && (
              <>
                <span aria-hidden="true" className="hidden sm:inline shrink-0 text-[#E8B84B]/40">
                  ·
                </span>
                <span
                  className={`hidden sm:inline min-w-0 truncate ${
                    overdriveActive ? 'text-[#FF7B66] font-semibold' : 'text-[#F4EFE6]/65'
                  }`}
                >
                  {overdriveActive ? t('hud.overdriveActive') : t('hud.overdrive')}
                </span>
              </>
            )}
          </div>
        )}
        <div
          className={`h-1.5 w-24 sm:w-44 max-w-full overflow-hidden rounded-xs bg-[#132035] border ${
            overdriveActive ? 'border-[#FF7B66]/70' : 'border-[#E8B84B]/25'
          }`}
        >
          <div
            className={`h-full origin-left transition-transform duration-100 ${
              overdriveActive ? 'bg-[#FF7B66]' : 'bg-[#E8B84B]'
            }`}
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, overdriveRatio))})` }}
          />
        </div>
      </div>
      <div
        role={warningActive ? 'status' : undefined}
        aria-hidden={!warningActive}
        className={
          warningActive
            ? 'mt-0.5 flex items-center justify-center gap-1.5 max-w-full min-w-0 font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider whitespace-nowrap text-[#FF6B5A] animate-warning-pulse-fast'
            : 'hidden'
        }
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-[#FF4B3A]"
          aria-hidden="true"
        />
        <span className="min-w-0 truncate">{t('hud.warningCritical')}</span>
      </div>
    </div>
  );
});

interface ShieldsHullHudProps {
  hp: number;
  maxHp: number;
  damageFlashRatio: number;
  repairAnimRatio: number;
  repairPulseId: number;
  hullHealProgress: number;
  bastilhaShieldActive?: boolean;
  shieldColor?: ShieldColorId;
  hudScale: number;
  hudOpacity?: number;
  hudMode?: HudMode;
}

export const ShieldsHullHud = memo(function ShieldsHullHud({
  hp,
  maxHp,
  damageFlashRatio,
  repairAnimRatio,
  repairPulseId,
  hullHealProgress,
  bastilhaShieldActive = false,
  shieldColor = DEFAULT_SHIELD_COLOR_ID,
  hudScale,
  hudOpacity = 1,
  hudMode = 'full',
}: ShieldsHullHudProps) {
  const { t } = useI18n();
  const shieldDef = SHIELD_COLOR_DEFS[shieldColor] ?? SHIELD_COLOR_DEFS[DEFAULT_SHIELD_COLOR_ID];
  const flashing = damageFlashRatio > 0.15;
  const repairActive = repairAnimRatio > 0.01;
  const repairProgress = Math.max(0, Math.min(1, 1 - repairAnimRatio));
  const clipTop = Math.round((1 - repairProgress) * 14);
  const partialClipTop = Math.round((1 - Math.max(0, Math.min(1, hullHealProgress))) * 14);
  const rootStyle = hudOpacity < 1 ? { zoom: hudScale, opacity: hudOpacity } : { zoom: hudScale };

  return (
    <div
      className="flex flex-col items-end gap-1 min-w-0 max-w-full"
      style={rootStyle}
    >
      <div
        className="flex items-center gap-1.5 max-w-full"
        aria-label={t('hud.shieldsAria', { hp, maxHp })}
      >
        <div className="flex items-center gap-1 shrink-0">
          {Array.from({ length: maxHp }).map((_, idx) => {
            const active = idx < hp;
            const isJustRepaired = repairActive && idx === hp - 1;
            const isPartialCharging = !active && idx === hp && hullHealProgress > 0.01;
            const activeClipTop = isJustRepaired ? clipTop : partialClipTop;
            return (
              <svg
                key={idx}
                viewBox="0 0 16 16"
                className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                  isJustRepaired ? 'animate-hull-diamond-repair' : ''
                }`}
                aria-hidden="true"
              >
                <defs>
                  <clipPath id={`hull-fill-${idx}`}>
                    <rect x="0" y={activeClipTop} width="16" height={16 - activeClipTop} />
                  </clipPath>
                </defs>
                <polygon
                  points="8,1 15,8 8,15 1,8"
                  fill={
                    isJustRepaired
                      ? 'rgba(92, 225, 255, 0.24)'
                      : isPartialCharging
                        ? 'rgba(92, 225, 255, 0.14)'
                        : active
                          ? flashing
                            ? '#FF7B66'
                            : repairActive
                              ? '#7AE4FF'
                              : shieldDef.fill
                          : 'transparent'
                  }
                  stroke={
                    flashing
                      ? '#FF7B66'
                      : isJustRepaired || isPartialCharging || (repairActive && active)
                        ? '#7AE4FF'
                        : active
                          ? shieldDef.stroke
                          : 'rgba(244,239,230,0.28)'
                  }
                  strokeWidth="1.4"
                />
                <polygon
                  points="8,1 15,8 8,15 1,8"
                  fill={isJustRepaired && repairProgress > 0.8 ? shieldDef.fill : '#5CE1FF'}
                  fillOpacity={isJustRepaired || isPartialCharging ? 1 : 0}
                  clipPath={`url(#hull-fill-${idx})`}
                />
              </svg>
            );
          })}
        </div>
        {bastilhaShieldActive && (
          <Shield
            className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            style={{ color: shieldDef.badgeColor }}
            aria-label={t('hud.shieldReady')}
          />
        )}
        {hudMode === 'full' && (
          <span
            className={`hidden sm:inline shrink-0 font-mono text-xs tabular-nums transition-colors duration-100 ${
              flashing
                ? 'text-[#FF7B66] font-semibold'
                : repairActive
                  ? 'text-[#7AE4FF] font-semibold'
                  : 'text-[#F4EFE6]/75'
            }`}
          >
            {hp}/{maxHp}
          </span>
        )}
      </div>
      <div
        className={repairActive ? 'flex items-center gap-1.5 max-w-full min-w-0' : 'hidden'}
        role={repairActive ? 'status' : undefined}
        aria-hidden={!repairActive}
      >
        <span className="min-w-0 truncate font-mono text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#7AE4FF]">
          {t('hud.repairingHull')}
        </span>
        <div className="h-1 w-12 sm:w-16 shrink-0 overflow-hidden rounded-xs bg-[#0E2438] border border-[#5CE1FF]/35">
          <div
            className="h-full origin-left bg-[#7AE4FF] transition-transform duration-75"
            style={{
              transform: `scaleX(${Math.max(0.05, Math.min(1, 1 - repairAnimRatio))})`,
            }}
          />
        </div>
      </div>
    </div>
  );
});

interface HudActionButtonsProps {
  isTouch: boolean;
  isPaused: boolean;
  onOpenSettings: () => void;
  onTogglePause: () => void;
  onHover: () => void;
}

export const HudActionButtons = memo(function HudActionButtons({
  isTouch,
  isPaused,
  onOpenSettings,
  onTogglePause,
  onHover,
}: HudActionButtonsProps) {
  const { t } = useI18n();
  return (
    <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onOpenSettings}
        onMouseEnter={onHover}
        aria-label={t('common.settings')}
        className={`group flex items-center justify-center rounded-md border border-[#E8B84B]/25 bg-[#0B1320]/80 text-[#F4EFE6]/85 transition-colors duration-150 hover:border-[#E8B84B] hover:text-[#E8B84B] cursor-pointer ${
          isTouch ? 'h-11 w-11' : 'h-11 w-11 sm:h-9 sm:w-9'
        }`}
      >
        <Settings className="h-4 w-4 transition-transform duration-200 group-hover:rotate-45" />
      </button>
      <button
        type="button"
        onClick={onTogglePause}
        onMouseEnter={onHover}
        aria-label={isPaused ? t('hud.resume') : t('hud.pause')}
        className={`flex items-center justify-center rounded-md border border-[#E8B84B]/25 bg-[#0B1320]/80 text-[#F4EFE6]/85 transition-colors duration-150 hover:border-[#E8B84B] hover:text-[#E8B84B] cursor-pointer ${
          isTouch ? 'h-11 w-11' : 'h-11 w-11 sm:h-9 sm:w-9'
        }`}
      >
        {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
    </div>
  );
});

interface WaveBannerHudProps {
  visible: boolean;
  waveBanner: string;
  hudScale: number;
  hudOpacity?: number;
  hudMode?: HudMode;
}

export const WaveBannerHud = memo(function WaveBannerHud({
  visible,
  waveBanner,
  hudScale,
  hudOpacity = 1,
  hudMode = 'full',
}: WaveBannerHudProps) {
  if (hudMode === 'minimal') return null;
  const nlIndex = waveBanner.indexOf('\n');
  const title = nlIndex >= 0 ? waveBanner.slice(0, nlIndex) : waveBanner;
  const subtitle = nlIndex >= 0 ? waveBanner.slice(nlIndex + 1) : '';
  const rootStyle = hudOpacity < 1 ? { zoom: hudScale, opacity: hudOpacity } : { zoom: hudScale };
  return (
    <div
      className={visible ? 'self-center text-center max-w-full px-2' : 'hidden'}
      style={rootStyle}
      aria-hidden={!visible}
    >
      <div className="font-display text-2xl sm:text-3xl tracking-[0.22em] text-[#E8B84B] truncate">
        {title}
      </div>
      {subtitle && hudMode === 'full' && (
        <div className="mt-0.5 font-mono text-[11px] sm:text-xs tracking-[0.14em] text-[#F4EFE6]/82 truncate">
          {subtitle}
        </div>
      )}
    </div>
  );
});

interface DashButtonHudProps {
  dashReadyRatio: number;
  dashPos: TouchPoint;
  dashScale: number;
  opacity: number;
  onDashPress: () => void;
}

const DASH_RADIUS = 29;
const DASH_CIRCUMFERENCE = 2 * Math.PI * DASH_RADIUS;

export const DashButtonHud = memo(function DashButtonHud({
  dashReadyRatio,
  dashPos,
  dashScale,
  opacity,
  onDashPress,
}: DashButtonHudProps) {
  const { t } = useI18n();
  const dashReady = dashReadyRatio >= 0.99;
  const dashOffset = DASH_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, dashReadyRatio)));

  return (
    <div
      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${dashPos.x * 100}%`,
        top: `${dashPos.y * 100}%`,
        opacity,
      }}
    >
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDashPress();
        }}
        onClick={onDashPress}
        aria-label={t('hud.dash')}
        style={{
          transform: `scale(${dashScale})`,
        }}
        className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-full border transition-transform duration-100 active:scale-95 cursor-pointer ${
          dashReady
            ? 'border-[#E8B84B] bg-[#132035]/90 text-[#E8B84B]'
            : 'border-[#E8B84B]/25 bg-[#0B1320]/75 text-[#F4EFE6]/45'
        }`}
      >
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r={DASH_RADIUS}
            fill="none"
            stroke="rgba(232, 184, 75, 0.16)"
            strokeWidth="2.5"
          />
          <circle
            cx="32"
            cy="32"
            r={DASH_RADIUS}
            fill="none"
            stroke={dashReady ? '#E8B84B' : '#B98D34'}
            strokeWidth="2.5"
            strokeDasharray={DASH_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
        <Zap className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-medium tracking-wide">
          {t('hud.dash')}
        </span>
      </button>
    </div>
  );
});

interface AbilityButtonHudProps {
  readyRatio: number;
  active: boolean;
  kind: AbilityKind;
  dashPos: TouchPoint;
  dashScale: number;
  opacity: number;
  onPress: () => void;
}

export const AbilityButtonHud = memo(function AbilityButtonHud({
  readyRatio,
  active,
  kind,
  dashPos,
  dashScale,
  opacity,
  onPress,
}: AbilityButtonHudProps) {
  const { t } = useI18n();
  const ready = readyRatio >= 0.99;
  const offset = DASH_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, readyRatio)));
  // Fica logo acima do botão de impulso, sem depender de mais uma posição configurável.
  const top = Math.max(0.12, dashPos.y - 0.24);

  return (
    <div
      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${dashPos.x * 100}%`, top: `${top * 100}%`, opacity }}
    >
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onPress();
        }}
        onClick={onPress}
        aria-label={t(`ability.${kind}.name` as TranslationKey)}
        style={{ transform: `scale(${dashScale})` }}
        className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-full border transition-transform duration-100 active:scale-95 cursor-pointer ${
          active
            ? 'border-[#7AE4FF] bg-[#10303F]/90 text-[#7AE4FF]'
            : ready
              ? 'border-[#E888FF] bg-[#241335]/90 text-[#E888FF]'
              : 'border-[#E888FF]/25 bg-[#0B1320]/75 text-[#F4EFE6]/45'
        }`}
      >
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r={DASH_RADIUS} fill="none" stroke="rgba(232, 136, 255, 0.16)" strokeWidth="2.5" />
          <circle
            cx="32"
            cy="32"
            r={DASH_RADIUS}
            fill="none"
            stroke={ready ? '#E888FF' : '#A863B8'}
            strokeWidth="2.5"
            strokeDasharray={DASH_CIRCUMFERENCE}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <Sparkles className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-medium tracking-wide">{t('hud.ability')}</span>
      </button>
    </div>
  );
});

interface MobileControlsHudProps {
  fixedSticks: boolean;
  moveSideCap: string;
  aimSideLower: string;
  dashReadyRatio: number;
  abilityReadyRatio: number;
  abilityActive: boolean;
  abilityKind: AbilityKind;
  dashPos: TouchPoint;
  dashScale: number;
  opacity: number;
  onDashPress: () => void;
  onAbilityPress: () => void;
}

export const MobileControlsHud = memo(function MobileControlsHud({
  fixedSticks,
  moveSideCap,
  aimSideLower,
  dashReadyRatio,
  abilityReadyRatio,
  abilityActive,
  abilityKind,
  dashPos,
  dashScale,
  opacity,
  onDashPress,
  onAbilityPress,
}: MobileControlsHudProps) {
  const { t } = useI18n();
  return (
    <>
      {!fixedSticks && (
        <div className="flex items-end justify-between pb-1">
          <div className="pl-1 pb-2 text-[11px] tracking-wide text-[#F4EFE6]/35">
            {t('hud.touchGuide', { moveSide: moveSideCap, aimSide: aimSideLower })}
          </div>
        </div>
      )}
      <DashButtonHud
        dashReadyRatio={dashReadyRatio}
        dashPos={dashPos}
        dashScale={dashScale}
        opacity={opacity}
        onDashPress={onDashPress}
      />
      <AbilityButtonHud
        readyRatio={abilityReadyRatio}
        active={abilityActive}
        kind={abilityKind}
        dashPos={dashPos}
        dashScale={dashScale}
        opacity={opacity}
        onPress={onAbilityPress}
      />
    </>
  );
});

interface BossHealthBarHudProps {
  visible: boolean;
  bossKind: BossKind | null;
  bossHpRatio: number;
  bossPhase: number;
  hudScale: number;
}

const BOSS_HUD_COLORS: Record<BossKind, string> = {
  SENTINEL: '#E8B84B',
  REAPER: '#3EC1B0',
  PRISM_MOTHER: '#7AE4FF',
  DREADNOUGHT: '#FF7B66',
  HYDRA: '#E888FF',
  ECLIPSE: '#D99B38',
};

const BOSS_NAME_KEYS: Record<
  BossKind,
  | 'boss.SENTINEL.name'
  | 'boss.REAPER.name'
  | 'boss.PRISM_MOTHER.name'
  | 'boss.DREADNOUGHT.name'
  | 'boss.HYDRA.name'
  | 'boss.ECLIPSE.name'
> = {
  SENTINEL: 'boss.SENTINEL.name',
  REAPER: 'boss.REAPER.name',
  PRISM_MOTHER: 'boss.PRISM_MOTHER.name',
  DREADNOUGHT: 'boss.DREADNOUGHT.name',
  HYDRA: 'boss.HYDRA.name',
  ECLIPSE: 'boss.ECLIPSE.name',
};

export const BossHealthBarHud = memo(function BossHealthBarHud({
  visible,
  bossKind,
  bossHpRatio,
  bossPhase,
  hudScale,
}: BossHealthBarHudProps) {
  const { t } = useI18n();
  const isMainBoss = isMainBossKind(bossKind);
  const isEnraged = isMainBoss && bossPhase >= 3;
  const isPrismMother = bossKind === 'PRISM_MOTHER';
  const accentColor = bossKind ? BOSS_HUD_COLORS[bossKind] : '#E8B84B';
  const nameKey = bossKind ? BOSS_NAME_KEYS[bossKind] : 'boss.mini.name';
  const clamped = Math.max(0, Math.min(1, bossHpRatio));

  return (
    <div
      className={
        visible && bossKind !== null
          ? 'self-center flex flex-col items-center gap-1 w-56 sm:w-80 max-w-full'
          : 'hidden'
      }
      style={{ zoom: hudScale }}
      aria-hidden={!visible || bossKind === null}
    >
      <div className="flex items-center justify-between w-full gap-2 text-[10px] sm:text-xs font-mono tracking-wider">
        <span className="font-display font-semibold truncate" style={{ color: accentColor }}>
          {t(nameKey)}
        </span>
        {isMainBoss && (
          <span
            className={`shrink-0 font-semibold ${
              isEnraged ? 'animate-warning-pulse-fast' : 'text-[#F4EFE6]/75'
            }`}
            style={isEnraged ? { color: accentColor } : undefined}
          >
            {isEnraged ? t('boss.enrage') : t('boss.phase', { phase: bossPhase })}
          </span>
        )}
      </div>

      <div
        className="relative h-2 w-full overflow-hidden rounded-xs bg-[#0B1320]/85 border"
        style={{ borderColor: `${accentColor}8C` }}
      >
        <div
          className="h-full origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${clamped})`, backgroundColor: accentColor }}
        />
        {isMainBoss && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-[33%] w-px bg-[#0B1320]/75"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-[66%] w-px bg-[#0B1320]/75"
            />
          </>
        )}
        {isPrismMother && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-[#0B1320]/75"
          />
        )}
      </div>
    </div>
  );
});

interface UpgradesHudProps {
  upgrades: Readonly<Record<string, number>>;
  upgradesVersion: number;
  hudScale: number;
  hudOpacity?: number;
  hudMode?: HudMode;
}

export const UpgradesHud = memo(function UpgradesHud({
  upgrades,
  upgradesVersion,
  hudScale,
  hudOpacity = 1,
  hudMode = 'full',
}: UpgradesHudProps) {
  const { t } = useI18n();
  if (hudMode !== 'full' || upgradesVersion <= 0) return null;

  const activeItems: Array<{ id: UpgradeId; level: number; isSuperior: boolean }> = [];
  for (let i = 0; i < UPGRADE_CATALOG.length; i++) {
    const def = UPGRADE_CATALOG[i];
    const level = upgrades[def.id] ?? 0;
    if (level > 0) {
      activeItems.push({
        id: def.id,
        level,
        isSuperior: def.tier === 'superior',
      });
    }
  }
  if (activeItems.length === 0) return null;

  const rootStyle = hudOpacity < 1 ? { zoom: hudScale, opacity: hudOpacity } : { zoom: hudScale };
  return (
    <div
      className="flex flex-wrap items-center gap-1 max-w-full"
      style={rootStyle}
      aria-label={t('upgrade.activeAria')}
    >
      {activeItems.map((item) => {
        const meta = UPGRADE_VISUALS[item.id];
        const Icon = meta.icon;
        return (
          <div
            key={item.id}
            title={`${t(meta.nameKey)} (${item.level})`}
            className={`relative flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-[2px] border bg-gradient-to-b from-[#152238]/92 to-[#0B1320]/92 ${
              item.isSuperior
                ? 'border-[#FF7B66]/55 text-[#FF7B66]'
                : 'border-[#E8B84B]/42 text-[#E8B84B]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span
              className={`absolute -bottom-0.5 -right-0.5 rounded-[1px] border bg-[#0B1422] px-0.5 font-mono text-[8px] font-bold leading-none tabular-nums text-[#F4EFE6] ${
                item.isSuperior ? 'border-[#FF7B66]/45' : 'border-[#E8B84B]/40'
              }`}
            >
              {item.level}
            </span>
          </div>
        );
      })}
    </div>
  );
});

