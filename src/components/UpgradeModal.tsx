import { memo } from 'react';
import { UPGRADE_DEFS_BY_ID, UpgradeId, UpgradeTier } from '../game/types';
import { useI18n } from '../i18n';
import { UPGRADE_VISUALS } from './upgradeVisuals';

export { UPGRADE_VISUALS } from './upgradeVisuals';

interface UpgradeModalProps {
  open: boolean;
  tier: UpgradeTier | null;
  choices: readonly UpgradeId[];
  upgrades: Readonly<Record<string, number>>;
  onSelect: (id: UpgradeId) => void;
  onHover: () => void;
}

interface CardPalette {
  accentHex: string;
  surfaceClass: string;
  textAccentClass: string;
  titleHoverClass: string;
  ringStrokeClass: string;
  auraBg: string;
  pipFilledClass: string;
  pipNextClass: string;
  focusClass: string;
}

const PALETTE_COMMON: CardPalette = {
  accentHex: '#E8B84B',
  surfaceClass:
    'border-[#E8B84B]/32 bg-gradient-to-b from-[#172338] via-[#10192A] to-[#0B1220] hover:border-[#E8B84B]/90 hover:from-[#1D2C45] hover:via-[#142036]',
  textAccentClass: 'text-[#E8B84B]',
  titleHoverClass: 'group-hover:text-[#F6D37A]',
  ringStrokeClass: 'text-[#E8B84B]',
  auraBg: 'radial-gradient(circle, rgba(232, 184, 75, 0.28) 0%, rgba(232, 184, 75, 0) 70%)',
  pipFilledClass: 'bg-[#E8B84B] border-[#E8B84B]',
  pipNextClass: 'border-[#E8B84B] bg-[#E8B84B]/30',
  focusClass: 'focus-visible:outline-[#E8B84B]',
};

const PALETTE_SUPERIOR: CardPalette = {
  accentHex: '#FF7B66',
  surfaceClass:
    'border-[#FF7B66]/36 bg-gradient-to-b from-[#211B2D] via-[#141625] to-[#0C101C] hover:border-[#FF7B66] hover:from-[#2B2038] hover:via-[#1A1B2E]',
  textAccentClass: 'text-[#FF7B66]',
  titleHoverClass: 'group-hover:text-[#FFA696]',
  ringStrokeClass: 'text-[#FF7B66]',
  auraBg: 'radial-gradient(circle, rgba(255, 123, 102, 0.30) 0%, rgba(255, 123, 102, 0) 70%)',
  pipFilledClass: 'bg-[#FF7B66] border-[#FF7B66]',
  pipNextClass: 'border-[#FF7B66] bg-[#FF7B66]/30',
  focusClass: 'focus-visible:outline-[#FF7B66]',
};

const PALETTE_REPAIR: CardPalette = {
  accentHex: '#7AE4FF',
  surfaceClass:
    'border-[#3EC1B0]/38 bg-gradient-to-b from-[#10263A] via-[#0B1C2C] to-[#081320] hover:border-[#7AE4FF] hover:from-[#14314A] hover:via-[#0F2438]',
  textAccentClass: 'text-[#7AE4FF]',
  titleHoverClass: 'group-hover:text-[#A8EEFF]',
  ringStrokeClass: 'text-[#7AE4FF]',
  auraBg: 'radial-gradient(circle, rgba(122, 228, 255, 0.28) 0%, rgba(122, 228, 255, 0) 70%)',
  pipFilledClass: 'bg-[#7AE4FF] border-[#7AE4FF]',
  pipNextClass: 'border-[#7AE4FF] bg-[#7AE4FF]/30',
  focusClass: 'focus-visible:outline-[#7AE4FF]',
};

export const UpgradeModal = memo(function UpgradeModal({
  open,
  tier,
  choices,
  upgrades,
  onSelect,
  onHover,
}: UpgradeModalProps) {
  const { t } = useI18n();
  const isOpen = open && tier !== null && choices.length > 0;
  const isSuperior = tier === 'superior';

  const headerAccentText = isSuperior ? 'text-[#FF7B66]' : 'text-[#E8B84B]';
  const headerBorderColor = isSuperior ? 'border-[#FF7B66]/45' : 'border-[#E8B84B]/38';
  const headerCornerColor = isSuperior ? 'border-[#FF7B66]/75' : 'border-[#E8B84B]/70';
  const headerRuleColor = isSuperior ? 'via-[#FF7B66]/55' : 'via-[#E8B84B]/50';

  return (
    <div
      role="dialog"
      aria-modal={isOpen ? 'true' : undefined}
      aria-hidden={!isOpen}
      aria-labelledby="upgrade-modal-title"
      className={
        isOpen
          ? 'animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#060B14]/88 p-2.5 sm:p-5'
          : 'hidden'
      }
    >
      <div
        className={`animate-modal-panel relative max-h-[94dvh] w-full max-w-[54rem] overflow-y-auto touch-pan-y rounded-sm border bg-[#0B1422] p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.78)] ${headerBorderColor}`}
      >
        {/* Celestial Observatory Corner Brackets */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 left-1.5 h-3 w-3 border-t-2 border-l-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 border-t-2 border-r-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b-2 border-l-2 ${headerCornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 ${headerCornerColor}`}
        />

        {/* Header */}
        <div className="text-center">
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

          <p className="mt-0.5 text-xs sm:text-sm text-[#F4EFE6]/68">
            {t(isSuperior ? 'upgrade.subtitle.superior' : 'upgrade.subtitle.common')}
          </p>

          <div
            aria-hidden="true"
            className={`mx-auto mt-2.5 sm:mt-3 h-px w-40 bg-gradient-to-r from-transparent ${headerRuleColor} to-transparent`}
          />
        </div>

        {/* 3 Schematic Cards */}
        <div className="mt-3.5 sm:mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
          {choices.map((id, idx) => {
            const def = UPGRADE_DEFS_BY_ID[id];
            const meta = UPGRADE_VISUALS[id];
            const Icon = meta.icon;
            const currentLvl = upgrades[id] ?? 0;
            const nextLvl = currentLvl + 1;
            const isRepair = Boolean(def.isRepair);
            const palette = isRepair
              ? PALETTE_REPAIR
              : isSuperior
                ? PALETTE_SUPERIOR
                : PALETTE_COMMON;

            const levelLabel =
              currentLvl === 0
                ? t('upgrade.newBadge')
                : t('upgrade.level', { next: nextLvl, max: def.maxLevel });

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                onMouseEnter={onHover}
                style={{ animationDelay: isOpen ? `${idx * 45}ms` : undefined }}
                className={`${
                  isOpen ? 'animate-upgrade-card' : ''
                } group relative flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 overflow-hidden rounded-sm border p-3.5 sm:p-4 text-left sm:text-center transition-[transform,border-color,background-color] duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.surfaceClass} ${palette.focusClass}`}
              >
                {/* Top & Bottom Illuminated Hairlines */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-current to-transparent opacity-45 group-hover:opacity-100 transition-opacity duration-200 ${palette.textAccentClass}`}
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
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: def.maxLevel }).map((_, pipIdx) => {
                        const stateClass =
                          pipIdx < currentLvl
                            ? palette.pipFilledClass
                            : pipIdx === currentLvl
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
                      className={`font-mono text-[10px] font-semibold tracking-[0.12em] tabular-nums whitespace-nowrap ${
                        currentLvl === 0 ? palette.textAccentClass : 'text-[#F4EFE6]/72'
                      }`}
                    >
                      {levelLabel}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`font-mono text-[11px] font-semibold tabular-nums text-[#F4EFE6]/40 group-hover:text-current transition-colors ${palette.textAccentClass}`}
                  >
                    {idx + 1}
                  </span>
                </div>

                {/* Astrolabe Emblem Medallion */}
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

                {/* Title, Hairline Divider & Description */}
                <div className="min-w-0 flex-1 flex flex-col sm:items-center">
                  <div className="flex items-center justify-between gap-2 sm:justify-center">
                    <h3
                      className={`font-display text-sm sm:text-[15px] font-semibold leading-snug tracking-wide text-[#F4EFE6] transition-colors ${palette.titleHoverClass}`}
                    >
                      {t(meta.nameKey)}
                    </h3>
                    <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {Array.from({ length: def.maxLevel }).map((_, pipIdx) => {
                          const stateClass =
                            pipIdx < currentLvl
                              ? palette.pipFilledClass
                              : pipIdx === currentLvl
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
                        className={`font-mono text-[10px] font-semibold tracking-wider tabular-nums ${
                          currentLvl === 0 ? palette.textAccentClass : 'text-[#F4EFE6]/72'
                        }`}
                      >
                        {levelLabel}
                      </span>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`hidden sm:block my-2 h-px w-12 origin-center scale-x-100 group-hover:scale-x-150 bg-gradient-to-r from-transparent via-current to-transparent opacity-35 group-hover:opacity-80 transition-[transform,opacity] duration-200 ${palette.textAccentClass}`}
                  />

                  <p className="mt-1 sm:mt-0 text-xs leading-relaxed text-[#F4EFE6]/76">
                    {t(meta.descKey)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 sm:mt-5 text-center font-mono text-[11px] text-[#F4EFE6]/48">
          {t('upgrade.hint')}
        </p>
      </div>
    </div>
  );
});
