import { CSSProperties, Fragment, memo, useRef } from 'react';
import { RefreshCw, Skull } from 'lucide-react';
import {
  UPGRADE_DEFS_BY_ID,
  UpgradeChoice,
  UpgradeId,
  UpgradeRarity,
  UpgradeTier,
} from '../game/types';
import {
  computeEmergencyRepairHeal,
  computeHullMaxHpDelta,
  computeLevelGainForChoice,
  computeSentinelRepairHeal,
} from '../game/upgradeRarity';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { TranslationKey, useI18n } from '../i18n';
import type { RiskId } from '../game/risks';
import { FramedUpgradeCard, FRAME_ACCENTS, type CardFrameColor } from './FramedUpgradeCard';
import { UPGRADE_VISUALS } from './upgradeVisuals';

export { UPGRADE_VISUALS } from './upgradeVisuals';

interface UpgradeModalProps {
  open: boolean;
  tier: UpgradeTier | null;
  choices: readonly UpgradeChoice[];
  rerolls: number;
  rerollSeq: number;
  riskOffer?: RiskId | null;
  onSelectRisk?: () => void;
  upgrades: Readonly<Record<string, number>>;
  hudScale?: number;
  hudOpacity?: number;
  hudMargin?: number;
  onSelect: (id: UpgradeId) => void;
  onReroll: () => void;
  onHover: () => void;
}

interface RarityPalette {
  surfaceClass: string;
  textAccentClass: string;
  titleHoverClass: string;
  ringStrokeClass: string;
  auraBg: string;
  pipFilledClass: string;
  pipNextClass: string;
  focusClass: string;
  badgeClass: string;
  labelKey: 'upgrade.rarity.common' | 'upgrade.rarity.rare' | 'upgrade.rarity.legendary';
}

const RARITY_FRAMES: Record<UpgradeRarity, CardFrameColor> = {
  common: 'blue',
  rare: 'purple',
  legendary: 'gold',
};

const RARITY_PALETTES: Record<UpgradeRarity, RarityPalette> = {
  common: {
    surfaceClass:
      'border-[#C4BA9A]/36 bg-gradient-to-b from-[#172338] via-[#10192A] to-[#0B1220] hover:border-[#D8B96E]/90 hover:from-[#1D2C45] hover:via-[#142036]',
    textAccentClass: 'text-[#D8B96E]',
    titleHoverClass: 'group-hover:text-[#F4DC9A]',
    ringStrokeClass: 'text-[#C4BA9A]',
    auraBg: 'radial-gradient(circle, rgba(216, 185, 110, 0.22) 0%, rgba(216, 185, 110, 0) 70%)',
    pipFilledClass: 'bg-[#D8B96E] border-[#D8B96E]',
    pipNextClass: 'border-[#D8B96E] bg-[#D8B96E]/32',
    focusClass: 'focus-visible:outline-[#D8B96E]',
    badgeClass: 'border-[#C4BA9A]/45 bg-[#1C283C] text-[#E6D4A6]',
    labelKey: 'upgrade.rarity.common',
  },
  rare: {
    surfaceClass:
      'border-[#5CE1FF]/52 bg-gradient-to-b from-[#10283E] via-[#0C1D30] to-[#081322] hover:border-[#7AE4FF] hover:from-[#153552] hover:via-[#10263D]',
    textAccentClass: 'text-[#7AE4FF]',
    titleHoverClass: 'group-hover:text-[#B5F2FF]',
    ringStrokeClass: 'text-[#7AE4FF]',
    auraBg: 'radial-gradient(circle, rgba(122, 228, 255, 0.30) 0%, rgba(122, 228, 255, 0) 70%)',
    pipFilledClass: 'bg-[#7AE4FF] border-[#7AE4FF]',
    pipNextClass: 'border-[#7AE4FF] bg-[#7AE4FF]/34',
    focusClass: 'focus-visible:outline-[#7AE4FF]',
    badgeClass: 'border-[#5CE1FF]/60 bg-[#0D2B42] text-[#9EEBFF]',
    labelKey: 'upgrade.rarity.rare',
  },
  legendary: {
    surfaceClass:
      'border-[#FFB86B]/72 bg-gradient-to-b from-[#2E1E28] via-[#1B1424] to-[#0F0C18] hover:border-[#FFD48A] hover:from-[#3A2431] hover:via-[#23192D]',
    textAccentClass: 'text-[#FFC978]',
    titleHoverClass: 'group-hover:text-[#FFE3AE]',
    ringStrokeClass: 'text-[#FF9D6E]',
    auraBg: 'radial-gradient(circle, rgba(255, 184, 107, 0.36) 0%, rgba(255, 123, 102, 0) 70%)',
    pipFilledClass: 'bg-[#FFC978] border-[#FFC978]',
    pipNextClass: 'border-[#FF9D6E] bg-[#FFB86B]/38',
    focusClass: 'focus-visible:outline-[#FFC978]',
    badgeClass: 'border-[#FFB86B]/75 bg-[#331E26] text-[#FFD996]',
    labelKey: 'upgrade.rarity.legendary',
  },
};

// Distinct shape per rarity for colorblind accessibility (circle / diamond / star)
function RarityShapeIcon({ rarity, className }: { rarity: UpgradeRarity; className?: string }) {
  if (rarity === 'common') {
    return (
      <svg viewBox="0 0 12 12" className={className} aria-hidden="true">
        <circle cx="6" cy="6" r="4" fill="currentColor" />
      </svg>
    );
  }
  if (rarity === 'rare') {
    return (
      <svg viewBox="0 0 12 12" className={className} aria-hidden="true">
        <polygon points="6,1 11,6 6,11 1,6" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 12 12" className={className} aria-hidden="true">
      <polygon
        points="6,0.6 7.6,4.2 11.4,4.5 8.5,7.0 9.4,10.8 6,8.8 2.6,10.8 3.5,7.0 0.6,4.5 4.4,4.2"
        fill="currentColor"
      />
    </svg>
  );
}

function formatConcreteEffect(
  id: UpgradeId,
  rarity: UpgradeRarity,
  currentLvl: number,
  nextLvl: number,
  levelGain: number,
  t: ReturnType<typeof useI18n>['t']
): string {
  switch (id) {
    case 'fireRate': {
      const from = `+${Math.round((1 - Math.pow(0.88, currentLvl)) * 100)}%`;
      const to = `+${Math.round((1 - Math.pow(0.88, nextLvl)) * 100)}%`;
      return t('upgrade.effect.fireRate', { from, to });
    }
    case 'damage':
      return t('upgrade.effect.damage', {
        from: `+${currentLvl * 25}%`,
        to: `+${nextLvl * 25}%`,
      });
    case 'hull1':
      return t('upgrade.effect.hull1', {
        delta: computeHullMaxHpDelta('hull1', rarity, levelGain),
      });
    case 'hull2':
      return t('upgrade.effect.hull2', {
        delta: computeHullMaxHpDelta('hull2', rarity, levelGain),
      });
    case 'dashCooldown': {
      const from = `-${Math.round((1 - Math.pow(0.85, currentLvl)) * 100)}%`;
      const to = `-${Math.round((1 - Math.pow(0.85, nextLvl)) * 100)}%`;
      return t('upgrade.effect.dashCooldown', { from, to });
    }
    case 'moveSpeed':
      return t('upgrade.effect.moveSpeed', {
        from: `+${currentLvl * 6}%`,
        to: `+${nextLvl * 6}%`,
      });
    case 'overdriveCharge':
      return t('upgrade.effect.overdriveCharge', {
        from: `+${currentLvl * 20}%`,
        to: `+${nextLvl * 20}%`,
      });
    case 'multiShot':
      return t('upgrade.effect.multiShot', { from: currentLvl, to: nextLvl });
    case 'piercing':
      return t('upgrade.effect.piercing', { from: currentLvl, to: nextLvl });
    case 'overdrivePlus':
      return t('upgrade.effect.overdrivePlus', {
        from: `+${currentLvl * 50}%`,
        to: `+${nextLvl * 50}%`,
      });
    case 'dashTrail':
      return t('upgrade.effect.dashTrail', {
        from: `${Math.round(currentLvl * 0.9 * 10) / 10}`,
        to: `${Math.round(nextLvl * 0.9 * 10) / 10}`,
      });
    case 'emergencyRepair':
      return t('upgrade.effect.emergencyRepair', {
        heal: computeEmergencyRepairHeal(rarity),
      });
    case 'sparkMagnet':
      return t('upgrade.effect.sparkMagnet', {
        from: `+${currentLvl * 60}%`,
        to: `+${nextLvl * 60}%`,
      });
    case 'sentinelBastion':
      return t('upgrade.effect.sentinelBastion', {
        maxDelta: computeHullMaxHpDelta('sentinelBastion', rarity, levelGain),
        heal: computeSentinelRepairHeal(rarity),
      });
    default:
      return t('upgrade.levelDelta', { from: currentLvl, to: nextLvl });
  }
}

function UpgradeModalInner({
  open,
  tier,
  choices,
  rerolls,
  rerollSeq,
  riskOffer = null,
  onSelectRisk,
  upgrades,
  hudScale = 1,
  hudOpacity = 1,
  hudMargin = 0,
  onSelect,
  onReroll,
  onHover,
}: UpgradeModalProps) {
  const { t } = useI18n();
  const isOpen = open && tier !== null && choices.length > 0;
  const isSuperior = tier === 'superior';

  const headerAccentText = isSuperior ? 'text-[#FF9D6E]' : 'text-[#E8B84B]';
  const headerBorderColor = isSuperior ? 'border-[#FF9D6E]/45' : 'border-[#E8B84B]/38';
  const headerCornerColor = isSuperior ? 'border-[#FF9D6E]/75' : 'border-[#E8B84B]/70';
  const headerRuleColor = isSuperior ? 'via-[#FF9D6E]/55' : 'via-[#E8B84B]/50';
  const canReroll = rerolls > 0;

  const clampedScale = Math.max(0.85, Math.min(1.15, hudScale));
  const invScalePct = clampedScale > 1 ? `${(100 / clampedScale).toFixed(2)}%` : undefined;
  const backdropStyle: CSSProperties | undefined =
    hudMargin > 0 ? ({ '--hud-margin': `${hudMargin}px` } as CSSProperties) : undefined;
  const wrapperStyle: CSSProperties | undefined =
    hudOpacity < 1 || clampedScale !== 1
      ? {
          ...(hudOpacity < 1 ? { opacity: hudOpacity } : {}),
          ...(clampedScale !== 1
            ? {
                transform: `scale(${clampedScale})`,
                transformOrigin: 'center center',
                ...(invScalePct ? { width: invScalePct, height: invScalePct } : {}),
              }
            : {}),
        }
      : undefined;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, isOpen);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal={isOpen ? 'true' : undefined}
      aria-hidden={!isOpen}
      aria-labelledby="upgrade-modal-title"
      style={backdropStyle}
      className={
        isOpen
          ? 'animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#060B14]/88 pl-[calc(max(0.625rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.625rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.625rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.625rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]'
          : 'hidden'
      }
    >
      <div
        className="pointer-events-none flex h-full w-full items-center justify-center"
        style={wrapperStyle}
      >
      <div
        className={`animate-modal-panel pointer-events-auto relative max-h-[94%] w-full max-w-[60rem] overflow-y-auto touch-pan-y rounded-sm border bg-[#0B1422] p-4 sm:border-transparent sm:bg-transparent sm:p-1 [@media(max-height:480px)]:p-1 ${headerBorderColor}`}
      >
        {/* Corner Brackets */}
        <span
          aria-hidden="true"
          className={`pointer-events-none sm:hidden absolute top-1.5 left-1.5 h-3 w-3 border-t-2 border-l-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none sm:hidden absolute top-1.5 right-1.5 h-3 w-3 border-t-2 border-r-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none sm:hidden absolute bottom-1.5 left-1.5 h-3 w-3 border-b-2 border-l-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none sm:hidden absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 ${headerCornerColor}`}
        />

        {/* Header (só visível no celular em pé; nas telas largas fica apenas para leitores de tela) */}
        <div className="text-center sm:sr-only">
          <div className="mx-auto flex max-w-xs items-center justify-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-px flex-1 bg-gradient-to-r from-transparent to-current opacity-40 ${headerAccentText}`}
            />
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rotate-45 border border-current ${headerAccentText}`}
            />
            <span
              className={`font-mono text-[10px] font-semibold tracking-[0.26em] uppercase ${headerAccentText}`}
            >
              {t(isSuperior ? 'upgrade.tier.superior' : 'upgrade.tier.common')}
            </span>
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rotate-45 border border-current ${headerAccentText}`}
            />
            <span
              aria-hidden="true"
              className={`h-px flex-1 bg-gradient-to-l from-transparent to-current opacity-40 ${headerAccentText}`}
            />
          </div>

          <h2
            id="upgrade-modal-title"
            className="mt-1.5 font-display text-lg sm:text-2xl font-semibold tracking-[0.14em] text-[#F4EFE6] text-balance"
          >
            {t(isSuperior ? 'upgrade.title.superior' : 'upgrade.title.common')}
          </h2>

          <p className="mt-0.5 text-xs sm:text-sm text-[#F4EFE6]/68 [@media(max-height:480px)]:hidden">
            {t(isSuperior ? 'upgrade.subtitle.superior' : 'upgrade.subtitle.common')}
          </p>

          <div
            aria-hidden="true"
            className={`mx-auto mt-2.5 sm:mt-3 h-px w-40 bg-gradient-to-r from-transparent ${headerRuleColor} to-transparent [@media(max-height:480px)]:hidden`}
          />
        </div>

        {/* 3 Schematic Cards */}
        <div
          className={`mt-3.5 sm:mt-0 grid grid-cols-1 gap-2.5 sm:gap-3 ${
            riskOffer && onSelectRisk ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          {choices.map((choice, idx) => {
            const { id, rarity } = choice;
            const def = UPGRADE_DEFS_BY_ID[id];
            const meta = UPGRADE_VISUALS[id];
            const Icon = meta.icon;
            const currentLvl = upgrades[id] ?? 0;
            const levelGain = computeLevelGainForChoice(def, currentLvl, rarity);
            const nextLvl = Math.min(def.maxLevel, currentLvl + levelGain);
            const palette = RARITY_PALETTES[rarity];
            const isLegendary = rarity === 'legendary';

            const levelLabel =
              currentLvl === 0
                ? def.exclusiveBoss
                  ? t('boss.exclusiveBadge')
                  : t('upgrade.newBadge')
                : t('upgrade.levelDelta', { from: currentLvl, to: nextLvl });

            const effectText = formatConcreteEffect(id, rarity, currentLvl, nextLvl, levelGain, t);

            const frameAccent = FRAME_ACCENTS[RARITY_FRAMES[rarity]];
            const framedIndicator = (
              <span className="flex items-center gap-[2cqw]" style={{ color: frameAccent }}>
                <span className="flex items-center gap-[1.6cqw]" aria-hidden="true">
                  {Array.from({ length: def.maxLevel }).map((_, pipIdx) => (
                    <span
                      key={pipIdx}
                      className="rotate-45 border border-current"
                      style={{
                        width: '2.4cqw',
                        height: '2.4cqw',
                        background:
                          pipIdx < currentLvl
                            ? 'currentColor'
                            : pipIdx < nextLvl
                              ? 'color-mix(in srgb, currentColor 35%, transparent)'
                              : 'transparent',
                        opacity: pipIdx < nextLvl ? 1 : 0.4,
                      }}
                    />
                  ))}
                </span>
                <span
                  className="font-mono font-semibold tabular-nums whitespace-nowrap"
                  style={{ fontSize: 'clamp(8px, 4.4cqw, 11px)' }}
                >
                  {levelLabel}
                </span>
              </span>
            );

            return (
              <Fragment key={`${rerollSeq}-${id}`}>
              <FramedUpgradeCard
                frame={RARITY_FRAMES[rarity]}
                title={t(meta.nameKey)}
                srLabel={t(palette.labelKey)}
                icon={<Icon />}
                indicator={framedIndicator}
                effect={effectText}
                description={t(meta.descKey)}
                onClick={() => onSelect(id)}
                onHover={onHover}
                className={`hidden sm:block ${isOpen ? 'animate-upgrade-card' : ''}`}
                style={{ animationDelay: isOpen ? `${idx * 60}ms` : undefined }}
              />
              <button
                type="button"
                onClick={() => onSelect(id)}
                onMouseEnter={onHover}
                style={{ animationDelay: isOpen ? `${idx * 60}ms` : undefined }}
                className={`${
                  isOpen ? 'animate-upgrade-card' : ''
                } sm:hidden group relative flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 overflow-hidden rounded-sm border p-3.5 sm:p-4 text-left sm:text-center transition-[transform,border-color,background-color] duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.surfaceClass} ${palette.focusClass}`}
              >
                {/* Legendary gentle opacity-only pulsing edge glow */}
                {isLegendary && (
                  <span
                    aria-hidden="true"
                    className="animate-legendary-glow pointer-events-none absolute inset-0 rounded-sm border border-[#FFD48A]/85"
                  />
                )}

                {/* Top & Bottom Illuminated Hairlines */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-current to-transparent opacity-55 group-hover:opacity-100 transition-opacity duration-200 ${palette.textAccentClass}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-3 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-current to-transparent opacity-0 group-hover:opacity-90 transition-opacity duration-200 ${palette.textAccentClass}`}
                />

                {/* Subtle Radial Emblem Glow (pure CSS gradient, no blur filter) */}
                <span
                  aria-hidden="true"
                  style={{ background: palette.auraBg }}
                  className="pointer-events-none absolute -top-8 left-1/2 hidden sm:block h-28 w-28 -translate-x-1/2 rounded-full opacity-55 group-hover:opacity-95 transition-opacity duration-200"
                />

                {/* Card Top Metadata Bar (Desktop/Tablet) */}
                <div className="hidden sm:flex items-center justify-between gap-2 pb-2.5 border-b border-[#F4EFE6]/8">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.1em] uppercase ${palette.badgeClass}`}
                  >
                    <RarityShapeIcon rarity={rarity} className="h-2.5 w-2.5 shrink-0" />
                    <span>{t(palette.labelKey)}</span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`font-mono text-[11px] font-semibold tabular-nums text-[#F4EFE6]/45 group-hover:text-current transition-colors ${palette.textAccentClass}`}
                  >
                    {idx + 1}
                  </span>
                </div>

                {/* Emblem Medallion */}
                <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 sm:mx-auto sm:my-3 items-center justify-center">
                  <svg
                    viewBox="0 0 64 64"
                    aria-hidden="true"
                    className={`absolute inset-0 h-full w-full transition-transform duration-300 ease-out group-hover:rotate-45 ${palette.ringStrokeClass}`}
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="29"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeOpacity="0.34"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="22.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="2.5 4"
                      strokeOpacity="0.48"
                    />
                    <line x1="32" y1="0.5" x2="32" y2="5.5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
                    <line x1="32" y1="58.5" x2="32" y2="63.5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
                    <line x1="0.5" y1="32" x2="5.5" y2="32" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
                    <line x1="58.5" y1="32" x2="63.5" y2="32" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
                  </svg>
                  <div
                    className={`relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-current/25 bg-[#08101C]/85 ${palette.textAccentClass}`}
                  >
                    <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5 transition-transform duration-200 group-hover:scale-110" />
                  </div>
                </div>

                {/* Title, Rarity (mobile), Level Pips & Concrete Effect */}
                <div className="min-w-0 flex-1 flex flex-col sm:items-center">
                  <div className="flex items-center justify-between gap-2 sm:justify-center">
                    <h3
                      className={`font-display text-sm sm:text-[15px] font-semibold leading-snug tracking-wide text-[#F4EFE6] transition-colors ${palette.titleHoverClass}`}
                    >
                      {t(meta.nameKey)}
                    </h3>
                    <span
                      className={`inline-flex sm:hidden items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.08em] uppercase shrink-0 ${palette.badgeClass}`}
                    >
                      <RarityShapeIcon rarity={rarity} className="h-2.5 w-2.5 shrink-0" />
                      <span>{t(palette.labelKey)}</span>
                    </span>
                  </div>

                  {/* Level pips + gain indicator */}
                  <div className="mt-1.5 flex items-center sm:justify-center gap-1.5">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: def.maxLevel }).map((_, pipIdx) => {
                        const stateClass =
                          pipIdx < currentLvl
                            ? palette.pipFilledClass
                            : pipIdx < nextLvl
                              ? palette.pipNextClass
                              : 'border-[#F4EFE6]/22 bg-transparent';
                        return (
                          <span
                            key={pipIdx}
                            className={`h-1.5 w-1.5 rotate-45 border ${stateClass}`}
                          />
                        );
                      })}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-semibold tracking-[0.08em] tabular-nums whitespace-nowrap ${
                        currentLvl === 0 || levelGain >= 2 ? palette.textAccentClass : 'text-[#F4EFE6]/78'
                      }`}
                    >
                      {levelLabel}
                    </span>
                  </div>

                  <p className={`mt-1.5 font-mono text-[11px] font-semibold ${palette.textAccentClass}`}>
                    {effectText}
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#F4EFE6]/72">
                    {t(meta.descKey)}
                  </p>
                </div>
              </button>
              </Fragment>
            );
          })}

          {riskOffer && onSelectRisk && (
            <FramedUpgradeCard
              frame="red"
              title={t(`risk.${riskOffer}.name` as TranslationKey)}
              srLabel={t('upgrade.risk.title')}
              icon={<Skull />}
              indicator={
                <span
                  className="font-mono font-semibold uppercase tracking-[0.12em]"
                  style={{ fontSize: 'clamp(8px, 4.4cqw, 11px)', color: FRAME_ACCENTS.red }}
                >
                  {t('upgrade.risk.title')}
                </span>
              }
              effect={t(`risk.${riskOffer}.gain` as TranslationKey)}
              description={t(`risk.${riskOffer}.cost` as TranslationKey)}
              onClick={onSelectRisk}
              onHover={onHover}
              className="hidden sm:block"
            />
          )}
        </div>

        {riskOffer && onSelectRisk && (
          <button
            type="button"
            onClick={onSelectRisk}
            onMouseEnter={onHover}
            className="mt-3 flex sm:hidden w-full cursor-pointer items-start gap-3 rounded-sm border border-[#FF7B66]/55 bg-gradient-to-r from-[#2A1217] via-[#1B0F18] to-[#120C16] px-3 py-2.5 text-left transition-colors duration-150 hover:border-[#FF9D8C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7B66]"
          >
            <Skull className="mt-0.5 h-5 w-5 shrink-0 text-[#FF7B66]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FF9D8C]">
                {t('upgrade.risk.title')} · {t(`risk.${riskOffer}.name` as TranslationKey)}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-[#F4EFE6]/80">
                {t(`risk.${riskOffer}.gain` as TranslationKey)}
              </span>
              <span className="block text-xs leading-relaxed text-[#FF9D8C]">
                {t(`risk.${riskOffer}.cost` as TranslationKey)}
              </span>
              <span className="mt-0.5 block font-mono text-[10px] text-[#F4EFE6]/45">
                {t('upgrade.risk.replaces')}
              </span>
            </span>
          </button>
        )}

        {/* Reroll Action & Shortcut Hint */}
        <div className="mt-4 sm:mt-3 flex flex-col sm:flex-row items-center justify-between sm:justify-center sm:gap-8 gap-2.5 border-t sm:border-t-0 border-[#F4EFE6]/10 pt-3 sm:pt-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReroll}
              disabled={!canReroll}
              onMouseEnter={canReroll ? onHover : undefined}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm border px-4 font-mono text-xs font-semibold tracking-[0.08em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7AE4FF] whitespace-nowrap ${
                canReroll
                  ? 'border-[#5CE1FF]/60 bg-[#0F263B] text-[#9EEBFF] hover:border-[#7AE4FF] hover:bg-[#14334F] cursor-pointer'
                  : 'border-[#F4EFE6]/18 bg-[#101826]/60 text-[#F4EFE6]/38 cursor-not-allowed opacity-60'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('upgrade.rerollBtn', { count: rerolls })}</span>
            </button>
            {!canReroll && (
              <span className="font-mono text-[11px] text-[#F4EFE6]/45">
                {t('upgrade.rerollEmpty')}
              </span>
            )}
          </div>

          <p className="text-center sm:text-left font-mono text-[11px] text-[#F4EFE6]/50 [@media(max-height:480px)]:hidden">
            {t('upgrade.hint')}
            {riskOffer && onSelectRisk && (
              <span className="hidden sm:block text-[#FF9D8C]/80">{t('upgrade.risk.replacesShort')}</span>
            )}
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}

export const UpgradeModal = memo(UpgradeModalInner);
export default UpgradeModal;
