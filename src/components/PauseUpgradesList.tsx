import { memo, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { getActiveSynergies } from '../game/synergies';
import { useI18n } from '../i18n';
import {
  UPGRADE_CARD_STYLES,
  UPGRADE_VISUALS,
  bossNameKey,
  getActiveUpgrades,
} from './upgradeVisuals';

interface PauseUpgradesListProps {
  upgrades: Readonly<Record<string, number>>;
  showTitle?: boolean;
  className?: string;
}

function PauseUpgradesListInner({
  upgrades,
  showTitle = true,
  className = '',
}: PauseUpgradesListProps) {
  const { t } = useI18n();
  const { items, totalLevels } = useMemo(() => getActiveUpgrades(upgrades), [upgrades]);
  const activeSynergies = useMemo(() => getActiveSynergies(upgrades), [upgrades]);

  return (
    <div className={`flex min-h-0 flex-1 flex-col text-left ${className}`}>
      {showTitle && (
        <div className="mb-2 shrink-0 text-[10px] font-semibold tracking-[0.12em] text-[#E8B84B]/85 uppercase">
          {t('pause.upgrades', { count: totalLevels })}
        </div>
      )}

      {activeSynergies.length > 0 && (
        <div className="mb-2 shrink-0 space-y-1 rounded border border-[#3EC1B0]/45 bg-[#3EC1B0]/12 p-1.5">
          <div className="flex items-center gap-1 text-[9.5px] font-semibold tracking-[0.1em] text-[#7AE4FF] uppercase">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t('synergy.title')}</span>
          </div>
          {activeSynergies.map((sid) => (
            <div key={sid} className="text-[10px] font-medium text-[#E8FCFF]">
              • {t(`synergy.${sid}`)}
            </div>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-md border border-[#E8B84B]/14 bg-[#0B1320]/45 px-3 py-4 text-center">
          <p className="text-[11px] text-[#F4EFE6]/50">{t('pause.noUpgrades')}</p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain touch-pan-y pr-1">
          {items.map(({ id, level, maxLevel, rarity, exclusiveBoss }) => {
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
                className={`flex min-w-0 flex-col gap-0.5 rounded border p-1.5 sm:p-2 ${style.borderClass}`}
              >
                <div className="flex min-w-0 items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${style.iconClass}`}
                      aria-hidden="true"
                    />
                    <span className="truncate text-[11px] font-semibold leading-tight text-[#F4EFE6]">
                      {t(meta.nameKey)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {isMaxed && (
                      <span className="inline-flex items-center rounded-sm border border-[#E8B84B]/55 bg-[#E8B84B]/18 px-1 py-px font-mono text-[8.5px] font-bold tracking-[0.06em] text-[#FFC978] uppercase">
                        {t('summary.maxLevel')}
                      </span>
                    )}
                    <span
                      className={`font-mono text-[9.5px] font-semibold leading-tight tabular-nums ${style.levelClass}`}
                    >
                      {levelText}
                    </span>
                  </div>
                </div>
                <p className="line-clamp-2 text-[9.5px] leading-snug text-[#F4EFE6]/68">
                  {t(meta.descKey)}
                </p>
                {exclusiveBoss && (
                  <div className="pt-0.5">
                    <span className="inline-flex max-w-full items-center gap-0.5 truncate rounded-sm border border-[#F4EFE6]/20 bg-[#0B1320]/70 px-1 py-px text-[8.5px] font-medium text-[#F4EFE6]/82">
                      <span aria-hidden="true">★</span>
                      <span className="truncate">{t(bossNameKey(exclusiveBoss))}</span>
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const PauseUpgradesList = memo(PauseUpgradesListInner);
export default PauseUpgradesList;
