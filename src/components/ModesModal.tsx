import { CSSProperties, useRef, useState } from 'react';
import { Calendar, Check, Flame, Play, ShieldAlert, Sparkles, Swords, X, Zap } from 'lucide-react';
import {
  GameMode,
  MODIFIER_DEFS,
  ModifierId,
  computeScoreMultiplier,
  getDailyDateKey,
  loadDailyBest,
} from '../game/modes';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useI18n } from '../i18n';

interface ModesModalProps {
  open: boolean;
  hudScale?: number;
  hudOpacity?: number;
  hudMargin?: number;
  onStart: (mode: GameMode, modifiers: ModifierId[]) => void;
  onClose: () => void;
  onHover: () => void;
  onSelectSound: () => void;
}

export function ModesModal({
  open,
  hudScale = 1,
  hudOpacity = 1,
  hudMargin = 0,
  onStart,
  onClose,
  onHover,
  onSelectSound,
}: ModesModalProps) {
  const { t } = useI18n();
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [modifiers, setModifiers] = useState<ModifierId[]>([]);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open);

  if (!open) return null;

  const dailyBest = loadDailyBest();
  const dateKey = getDailyDateKey();
  const multiplier = computeScoreMultiplier(modifiers);
  const bonusPct = Math.round((multiplier - 1) * 100);

  const toggleModifier = (id: ModifierId) => {
    onSelectSound();
    setModifiers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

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

  const modeItems: Array<{
    id: GameMode;
    icon: typeof Swords;
    title: string;
    desc: string;
    meta?: string;
  }> = [
    {
      id: 'standard',
      icon: Play,
      title: t('modes.standard'),
      desc: t('modes.standardDesc'),
    },
    {
      id: 'bossRush',
      icon: Swords,
      title: t('modes.bossRush'),
      desc: t('modes.bossRushDesc'),
    },
    {
      id: 'daily',
      icon: Calendar,
      title: t('modes.daily'),
      desc: t('modes.dailyDesc'),
      meta: dailyBest
        ? t('modes.dailyBest', {
            date: dateKey,
            score: dailyBest.score.toLocaleString(),
            wave: dailyBest.wave,
          })
        : t('modes.dailyNoRecord', { date: dateKey }),
    },
  ];

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modes-modal-title"
      style={backdropStyle}
      className="animate-modal-backdrop fixed inset-0 z-40 flex items-center justify-center bg-[#060B14]/86 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
    >
      <div className="flex h-full w-full items-center justify-center" style={wrapperStyle}>
        <div className="animate-modal-panel flex max-h-[94%] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/45 bg-[#101B2D] shadow-2xl">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#E8B84B]" aria-hidden="true" />
              <h2
                id="modes-modal-title"
                className="font-display text-sm sm:text-base font-semibold tracking-[0.16em] text-[#F4EFE6]"
              >
                {t('modes.title')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              aria-label={t('common.close')}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E8B84B]/25 bg-[#0B1320]/80 text-[#F4EFE6]/80 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y p-4 sm:p-5">
            {/* Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {modeItems.map((m) => {
                const Icon = m.icon;
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (selectedMode !== m.id) {
                        onSelectSound();
                        setSelectedMode(m.id);
                      }
                    }}
                    onMouseEnter={onHover}
                    className={`flex flex-col items-start gap-1.5 rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer ${
                      active
                        ? 'border-[#E8B84B] bg-[#E8B84B]/14 text-[#F4EFE6]'
                        : 'border-[#E8B84B]/20 bg-[#0B1320]/65 text-[#F4EFE6]/85 hover:border-[#E8B84B]/55'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-[#F6DC93]' : 'text-[#E8B84B]/80'}`}
                        aria-hidden="true"
                      />
                      {active && <Check className="h-3.5 w-3.5 text-[#F6DC93]" aria-hidden="true" />}
                    </div>
                    <div className="font-display text-xs font-bold tracking-[0.1em] text-[#F4EFE6]">
                      {m.title}
                    </div>
                    <p className="text-[11px] leading-snug text-[#F4EFE6]/72">{m.desc}</p>
                    {m.meta && (
                      <div className="mt-auto pt-1 font-mono text-[10px] text-[#7AE4FF]">
                        {m.meta}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Modifiers */}
            <div className="space-y-2 border-t border-[#E8B84B]/18 pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#E8B84B]">
                  {t('modes.modifiersTitle')}
                </h3>
                <span className="font-mono text-[11px] font-semibold text-[#7AE4FF]">
                  {bonusPct > 0
                    ? t('modes.multiplierActive', { mult: multiplier.toFixed(2) })
                    : t('modes.multiplierBase')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {MODIFIER_DEFS.map((mod) => {
                  const active = modifiers.includes(mod.id);
                  const ModIcon =
                    mod.id === 'fragileHull'
                      ? ShieldAlert
                      : mod.id === 'fastWaves'
                        ? Zap
                        : Sparkles;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleModifier(mod.id)}
                      onMouseEnter={onHover}
                      className={`flex items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer ${
                        active
                          ? 'border-[#3EC1B0] bg-[#3EC1B0]/14 text-[#F4EFE6]'
                          : 'border-[#E8B84B]/18 bg-[#0B1320]/60 text-[#F4EFE6]/82 hover:border-[#E8B84B]/45'
                      }`}
                    >
                      <ModIcon
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-[#7AE4FF]' : 'text-[#E8B84B]/80'}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold truncate">
                            {t(`modes.mod.${mod.id}`)}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-[#E8B84B]">
                            +{mod.scoreBonusPct}%
                          </span>
                        </div>
                        <div className="text-[10px] leading-tight text-[#F4EFE6]/70">
                          {t(`modes.mod.${mod.id}Desc`)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-2.5 sm:px-5">
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              className="inline-flex min-h-[38px] items-center justify-center rounded-md border border-[#E8B84B]/28 px-4 text-xs font-medium text-[#F4EFE6]/85 hover:border-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => onStart(selectedMode, modifiers)}
              onMouseEnter={onHover}
              className="solaris-btn-primary inline-flex min-h-[38px] items-center justify-center gap-2 px-5 font-display text-xs font-bold uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t('modes.start')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
