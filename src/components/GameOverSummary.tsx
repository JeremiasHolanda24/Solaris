import { CSSProperties, memo, useEffect, useMemo, useRef } from 'react';
import { Award, Rocket, RotateCcw, Trophy } from 'lucide-react';
import { formatDurationCompact } from '../game/stats';
import { AchievementId, EnemyType, RunSummaryData } from '../game/types';
import { TranslationKey, useI18n } from '../i18n';
import {
  UPGRADE_CARD_STYLES,
  UPGRADE_VISUALS,
  bossNameKey,
  getActiveUpgrades,
} from './upgradeVisuals';

interface GameOverSummaryProps {
  summary: RunSummaryData;
  hudScale?: number;
  hudOpacity?: number;
  hudMargin?: number;
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
  onHover?: () => void;
}

function enemyNameKey(type: EnemyType): TranslationKey {
  return `enemy.${type}` as TranslationKey;
}

function achievementNameKey(id: AchievementId): TranslationKey {
  return `ach.${id}.name` as TranslationKey;
}

function GameOverSummaryInner({
  summary,
  hudScale = 1,
  hudOpacity = 1,
  hudMargin = 0,
  onPlayAgain,
  onReturnToMenu,
  onHover,
}: GameOverSummaryProps) {
  const { numberLocale, t } = useI18n();
  const playAgainRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    playAgainRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        e.stopPropagation();
        onPlayAgain();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onReturnToMenu();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onPlayAgain, onReturnToMenu]);

  const { items: activeUpgrades, totalLevels: totalUpgradeLevels } = useMemo(
    () => getActiveUpgrades(summary.upgrades),
    [summary.upgrades]
  );

  const causeText = summary.causeEnemyType
    ? t('summary.causeBy', { enemy: t(enemyNameKey(summary.causeEnemyType)) })
    : t('summary.causeUnknown');

  const bossesTotal = summary.miniBossesDefeated + summary.bossesDefeated;
  const formattedTime = formatDurationCompact(summary.timeSec);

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

  return (
    <div
      className="animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#0B1320]/84 pl-[calc(max(0.625rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.625rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.625rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.625rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={backdropStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-wave-title"
    >
      <div
        className="pointer-events-none flex h-full w-full items-center justify-center"
        style={wrapperStyle}
      >
      <div className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-[620px] flex-col overflow-y-auto touch-pan-y rounded-lg border border-[#E8B84B]/40 bg-[#101B2D] p-4 sm:p-5 shadow-2xl">
        {/* Header */}
        <div className="text-center">
          {summary.newRecord && (
            <div className="animate-summary-stat mb-1.5 inline-flex items-center gap-1.5 rounded-sm border border-[#E8B84B]/60 bg-[#E8B84B]/16 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.16em] text-[#E8B84B]">
              <Trophy className="h-3 w-3" aria-hidden="true" />
              <span>{t('summary.newRecordBadge')}</span>
            </div>
          )}
          <h2
            id="game-over-wave-title"
            className="animate-summary-stat font-display text-2xl sm:text-3xl font-semibold tracking-[0.16em] text-[#F4EFE6]"
            style={{ animationDelay: '40ms' }}
          >
            {t('summary.waveTitle', { wave: summary.wave })}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#FF9B8A]/90">{causeText}</p>
          {summary.shipId && (
            <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.12em] text-[#7AE4FF]/85">
              <Rocket className="h-3 w-3" aria-hidden="true" />
              <span>
                {t('summary.shipUsed')}: {t(`ship.${summary.shipId}.name` as TranslationKey)}
              </span>
            </p>
          )}
        </div>

        {/* Score highlight */}
        <div
          className="animate-summary-stat mt-3 flex items-baseline justify-center gap-6 border-y border-[#E8B84B]/18 py-3"
          style={{ animationDelay: '90ms' }}
        >
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#F4EFE6]/55">
              {t('summary.score')}
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-bold text-[#E8B84B] tabular-nums">
              {summary.score.toLocaleString(numberLocale)}
            </div>
          </div>
          <div className="h-7 w-px bg-[#E8B84B]/18" aria-hidden="true" />
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#F4EFE6]/55">
              {t('summary.highScore')}
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold text-[#F4EFE6] tabular-nums">
              {summary.highScore.toLocaleString(numberLocale)}
            </div>
          </div>
        </div>

        {/* Core metrics grid */}
        <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 text-center">
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '130ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.time')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#F4EFE6] tabular-nums">
              {formattedTime}
            </div>
          </div>
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '170ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.kills')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#F4EFE6] tabular-nums">
              {summary.kills.toLocaleString(numberLocale)}
            </div>
          </div>
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '210ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.bosses')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#E8B84B] tabular-nums">
              {bossesTotal}
            </div>
          </div>
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '250ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.maxCombo')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#7AE4FF] tabular-nums">
              x{summary.maxCombo}
            </div>
          </div>
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '270ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.grazes')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#7AE4FF] tabular-nums">
              {summary.grazes.toLocaleString(numberLocale)}
            </div>
          </div>
          <div
            className="animate-summary-stat rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/70 px-1.5 py-2"
            style={{ animationDelay: '290ms' }}
          >
            <div className="text-[9px] sm:text-[10px] text-[#F4EFE6]/55 truncate">
              {t('summary.accuracy')}
            </div>
            <div className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#F4EFE6] tabular-nums">
              {summary.shotsFired > 0 ? `${summary.accuracyPct}%` : '—'}
            </div>
          </div>
        </div>

        {/* Upgrades chosen */}
        <div
          className="animate-summary-stat mt-3 rounded-md border border-[#E8B84B]/16 bg-[#0B1320]/55 px-3 py-2"
          style={{ animationDelay: '330ms' }}
        >
          <div className="text-[10px] font-semibold tracking-[0.12em] text-[#E8B84B]/80 uppercase">
            {t('summary.upgrades')} ({totalUpgradeLevels})
          </div>
          {activeUpgrades.length === 0 ? (
            <p className="mt-1 text-[11px] text-[#F4EFE6]/45">{t('summary.noUpgrades')}</p>
          ) : (
            <div className="mt-1.5 grid max-h-[34vh] grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain touch-pan-y pr-0.5 sm:grid-cols-3">
              {activeUpgrades.map(({ id, level, maxLevel, rarity, exclusiveBoss }) => {
                const meta = UPGRADE_VISUALS[id];
                const Icon = meta.icon;
                const style = UPGRADE_CARD_STYLES[rarity];
                const isMaxed = level >= maxLevel;
                const levelText =
                  maxLevel === 1
                    ? t('summary.upgradeUnique')
                    : t('summary.upgradeLevel', { level, max: maxLevel });

                return (
                  <div
                    key={id}
                    className={`flex min-w-0 flex-col gap-1 rounded border p-1.5 sm:p-2 ${style.borderClass}`}
                  >
                    <div className="flex min-w-0 items-start justify-between gap-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${style.iconClass}`}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[10.5px] font-semibold leading-tight text-[#F4EFE6]">
                          {t(meta.nameKey)}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[9.5px] font-semibold leading-tight tabular-nums ${style.levelClass}`}
                      >
                        {levelText}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[9.5px] leading-snug text-[#F4EFE6]/68">
                      {t(meta.descKey)}
                    </p>
                    {(isMaxed || exclusiveBoss) && (
                      <div className="mt-auto flex flex-wrap items-center gap-1 pt-0.5">
                        {isMaxed && (
                          <span className="inline-flex items-center rounded-sm border border-[#E8B84B]/55 bg-[#E8B84B]/18 px-1 py-px font-mono text-[8.5px] font-bold tracking-[0.06em] text-[#FFC978] uppercase">
                            {t('summary.maxLevel')}
                          </span>
                        )}
                        {exclusiveBoss && (
                          <span className="inline-flex max-w-full items-center gap-0.5 truncate rounded-sm border border-[#F4EFE6]/20 bg-[#0B1320]/70 px-1 py-px text-[8.5px] font-medium text-[#F4EFE6]/82">
                            <span aria-hidden="true">★</span>
                            <span className="truncate">{t(bossNameKey(exclusiveBoss))}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4EFE6]/8 pt-1.5 font-mono text-[10px] tabular-nums">
            <div className="flex items-center gap-2.5">
              <span className="text-[#E6D4A6]">
                ● {t('upgrade.rarity.common')}: {summary.upgradeRarityCounts.common}
              </span>
              <span className="text-[#7AE4FF]">
                ◆ {t('upgrade.rarity.rare')}: {summary.upgradeRarityCounts.rare}
              </span>
              <span className="text-[#FFC978]">
                ★ {t('upgrade.rarity.legendary')}: {summary.upgradeRarityCounts.legendary}
              </span>
            </div>
            <span className="text-[#F4EFE6]/65">
              {t('summary.rerollsUsed')}: {summary.rerollsUsed}
            </span>
          </div>
        </div>

        {/* Newly unlocked achievements */}
        {summary.unlockedAchievements.length > 0 && (
          <div
            className="animate-summary-stat mt-2.5 rounded-md border border-[#3EC1B0]/35 bg-[#3EC1B0]/10 px-3 py-2"
            style={{ animationDelay: '370ms' }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#7AE4FF] uppercase">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('summary.achievementsUnlocked')}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {summary.unlockedAchievements.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#E8B84B]/40 bg-[#101B2D] px-2 py-0.5 text-[11px] font-medium text-[#E8B84B]"
                >
                  {t(achievementNameKey(id))}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Newly unlocked Hangar ships/skins */}
        {summary.unlockedHangarItems && summary.unlockedHangarItems.length > 0 && (
          <div
            className="animate-summary-stat mt-2.5 rounded-md border border-[#E8B84B]/40 bg-[#E8B84B]/10 px-3 py-2"
            style={{ animationDelay: '390ms' }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#E8B84B] uppercase">
              <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('summary.unlockedInRun')}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {summary.unlockedHangarItems.map((item) => (
                <span
                  key={`${item.kind}-${item.id}`}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#7AE4FF]/40 bg-[#101B2D] px-2 py-0.5 text-[11px] font-medium text-[#7AE4FF]"
                >
                  {t(
                    (item.kind === 'ship'
                      ? `ship.${item.id}.name`
                      : `skin.${item.id}.name`) as TranslationKey
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons (>= 44px touch targets) */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            ref={playAgainRef}
            type="button"
            onClick={onPlayAgain}
            onMouseEnter={onHover}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md bg-[#E8B84B] px-5 text-sm font-semibold text-[#0B1320] transition-colors duration-150 hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('summary.playAgain')}</span>
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            onMouseEnter={onHover}
            className="inline-flex min-h-[46px] items-center justify-center rounded-md border border-[#E8B84B]/35 bg-[#132035] px-5 text-sm font-medium text-[#F4EFE6] transition-colors duration-150 hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
          >
            {t('summary.menu')}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

export const GameOverSummary = memo(GameOverSummaryInner);
export default GameOverSummary;
