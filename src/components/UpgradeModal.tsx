import { memo, type ComponentType } from 'react';
import {
  Crosshair,
  Flame,
  Gauge,
  GitFork,
  HeartPulse,
  Magnet,
  Shield,
  ShieldPlus,
  Sparkles,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import { UPGRADE_DEFS_BY_ID, UpgradeId, UpgradeTier } from '../game/types';
import { TranslationKey, useI18n } from '../i18n';

interface UpgradeVisualMeta {
  icon: ComponentType<{ className?: string }>;
  nameKey: TranslationKey;
  descKey: TranslationKey;
}

export const UPGRADE_VISUALS: Record<UpgradeId, UpgradeVisualMeta> = {
  fireRate: {
    icon: Flame,
    nameKey: 'upgrade.fireRate.name',
    descKey: 'upgrade.fireRate.desc',
  },
  damage: {
    icon: Crosshair,
    nameKey: 'upgrade.damage.name',
    descKey: 'upgrade.damage.desc',
  },
  hull1: {
    icon: Shield,
    nameKey: 'upgrade.hull1.name',
    descKey: 'upgrade.hull1.desc',
  },
  dashCooldown: {
    icon: Zap,
    nameKey: 'upgrade.dashCooldown.name',
    descKey: 'upgrade.dashCooldown.desc',
  },
  moveSpeed: {
    icon: Gauge,
    nameKey: 'upgrade.moveSpeed.name',
    descKey: 'upgrade.moveSpeed.desc',
  },
  overdriveCharge: {
    icon: Sparkles,
    nameKey: 'upgrade.overdriveCharge.name',
    descKey: 'upgrade.overdriveCharge.desc',
  },
  multiShot: {
    icon: GitFork,
    nameKey: 'upgrade.multiShot.name',
    descKey: 'upgrade.multiShot.desc',
  },
  piercing: {
    icon: Crosshair,
    nameKey: 'upgrade.piercing.name',
    descKey: 'upgrade.piercing.desc',
  },
  hull2: {
    icon: ShieldPlus,
    nameKey: 'upgrade.hull2.name',
    descKey: 'upgrade.hull2.desc',
  },
  overdrivePlus: {
    icon: Sun,
    nameKey: 'upgrade.overdrivePlus.name',
    descKey: 'upgrade.overdrivePlus.desc',
  },
  dashTrail: {
    icon: Wind,
    nameKey: 'upgrade.dashTrail.name',
    descKey: 'upgrade.dashTrail.desc',
  },
  emergencyRepair: {
    icon: HeartPulse,
    nameKey: 'upgrade.emergencyRepair.name',
    descKey: 'upgrade.emergencyRepair.desc',
  },
  sparkMagnet: {
    icon: Magnet,
    nameKey: 'upgrade.sparkMagnet.name',
    descKey: 'upgrade.sparkMagnet.desc',
  },
};

interface UpgradeModalProps {
  tier: UpgradeTier;
  choices: readonly UpgradeId[];
  upgrades: Readonly<Record<string, number>>;
  onSelect: (id: UpgradeId) => void;
  onHover: () => void;
}

export const UpgradeModal = memo(function UpgradeModal({
  tier,
  choices,
  upgrades,
  onSelect,
  onHover,
}: UpgradeModalProps) {
  const { t } = useI18n();
  const isSuperior = tier === 'superior';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      className="animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#0B1320]/82 p-3 sm:p-5"
    >
      <div
        className={`animate-modal-panel max-h-[92dvh] w-full max-w-3xl overflow-y-auto touch-pan-y rounded-lg border bg-[#101B2D] p-4 sm:p-7 shadow-2xl ${
          isSuperior ? 'border-[#FF7B66]/45' : 'border-[#E8B84B]/38'
        }`}
      >
        <div className="text-center">
          <div
            className={`inline-block rounded-sm border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.2em] ${
              isSuperior
                ? 'border-[#FF7B66]/50 bg-[#FF7B66]/10 text-[#FF7B66]'
                : 'border-[#E8B84B]/40 bg-[#E8B84B]/10 text-[#E8B84B]'
            }`}
          >
            {t(isSuperior ? 'upgrade.tier.superior' : 'upgrade.tier.common')}
          </div>

          <h2
            id="upgrade-modal-title"
            className="mt-2 font-display text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#F4EFE6]"
          >
            {t(isSuperior ? 'upgrade.title.superior' : 'upgrade.title.common')}
          </h2>

          <p className="mt-1 text-xs sm:text-sm text-[#F4EFE6]/70">
            {t(isSuperior ? 'upgrade.subtitle.superior' : 'upgrade.subtitle.common')}
          </p>
        </div>

        <div className="mt-4 sm:mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
          {choices.map((id, idx) => {
            const def = UPGRADE_DEFS_BY_ID[id];
            const meta = UPGRADE_VISUALS[id];
            const Icon = meta.icon;
            const currentLvl = upgrades[id] ?? 0;
            const nextLvl = currentLvl + 1;
            const isRepair = Boolean(def.isRepair);

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                onMouseEnter={onHover}
                className={`group relative flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2.5 rounded-md border p-3.5 sm:p-4 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] ${
                  isSuperior
                    ? isRepair
                      ? 'border-[#3EC1B0]/45 bg-[#0D2132] hover:border-[#7AE4FF] hover:bg-[#132B40]'
                      : 'border-[#FF7B66]/35 bg-[#132035] hover:border-[#FF7B66] hover:bg-[#192944]'
                    : isRepair
                      ? 'border-[#3EC1B0]/40 bg-[#0E2033] hover:border-[#7AE4FF] hover:bg-[#142A42]'
                      : 'border-[#E8B84B]/28 bg-[#132035] hover:border-[#E8B84B] hover:bg-[#182942]'
                }`}
              >
                <div className="flex shrink-0 items-center justify-between sm:w-full">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-md border ${
                      isRepair
                        ? 'border-[#7AE4FF]/45 bg-[#7AE4FF]/10 text-[#7AE4FF]'
                        : isSuperior
                          ? 'border-[#FF7B66]/45 bg-[#FF7B66]/10 text-[#FF7B66]'
                          : 'border-[#E8B84B]/40 bg-[#E8B84B]/10 text-[#E8B84B]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="hidden sm:flex items-center gap-1.5">
                    <span
                      className={`rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
                        currentLvl === 0
                          ? 'bg-[#3EC1B0]/18 text-[#7AE4FF]'
                          : 'bg-[#F4EFE6]/10 text-[#F4EFE6]/80'
                      }`}
                    >
                      {currentLvl === 0
                        ? t('upgrade.newBadge')
                        : t('upgrade.level', { next: nextLvl, max: def.maxLevel })}
                    </span>
                    <span className="rounded-xs border border-[#F4EFE6]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#F4EFE6]/55">
                      {idx + 1}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 sm:block">
                    <h3 className="font-display text-sm sm:text-base font-semibold tracking-wide text-[#F4EFE6] group-hover:text-[#E8B84B] transition-colors">
                      {t(meta.nameKey)}
                    </h3>
                    <span
                      className={`sm:hidden shrink-0 rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        currentLvl === 0
                          ? 'bg-[#3EC1B0]/18 text-[#7AE4FF]'
                          : 'bg-[#F4EFE6]/10 text-[#F4EFE6]/80'
                      }`}
                    >
                      {currentLvl === 0
                        ? t('upgrade.newBadge')
                        : t('upgrade.level', { next: nextLvl, max: def.maxLevel })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#F4EFE6]/72">
                    {t(meta.descKey)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 sm:mt-5 text-center font-mono text-[11px] text-[#F4EFE6]/45">
          {t('upgrade.hint')}
        </p>
      </div>
    </div>
  );
});
