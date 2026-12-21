import { CSSProperties } from 'react';
import { Check, Crosshair, Move, ShieldPlus, Sparkles, Zap } from 'lucide-react';
import {
  DEFAULT_GAMEPLAY_SETTINGS,
  GameplaySettings,
  formatBindingPair,
  formatMovementLabel,
} from '../game/types';
import { useI18n } from '../i18n';

interface TutorialModalProps {
  open: boolean;
  isTouch: boolean;
  gameplaySettings?: GameplaySettings;
  hudScale?: number;
  hudOpacity?: number;
  hudMargin?: number;
  disableFutureTutorial: boolean;
  onToggleDisableFuture: () => void;
  onConfirm: () => void;
  onHover: () => void;
}

export function TutorialModal({
  open,
  isTouch,
  gameplaySettings = DEFAULT_GAMEPLAY_SETTINGS,
  hudScale = 1,
  hudOpacity = 1,
  hudMargin = 0,
  disableFutureTutorial,
  onToggleDisableFuture,
  onConfirm,
  onHover,
}: TutorialModalProps) {
  const { lang, t } = useI18n();

  if (!open) return null;

  const { mobileControls, keyboardControls } = gameplaySettings;
  const moveSide =
    mobileControls.movePos.x < 0.5 ? t('side.leftLower') : t('side.rightLower');
  const aimSide =
    mobileControls.aimPos.x < 0.5 ? t('side.leftLower') : t('side.rightLower');
  const moveKeysLabel = formatMovementLabel(keyboardControls, lang);
  const shootKeysLabel = formatBindingPair(keyboardControls.shoot, lang);
  const dashKeysLabel = formatBindingPair(keyboardControls.dash, lang);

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
      className="animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#0B1320]/82 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={backdropStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div
        className="pointer-events-none flex h-full w-full items-center justify-center"
        style={wrapperStyle}
      >
      <div className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#E8B84B]/45 bg-[#101B2D] shadow-2xl">
        {/* Header */}
        <div className="shrink-0 border-b border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="tutorial-modal-title"
                className="font-display text-base sm:text-lg font-semibold tracking-[0.14em] text-[#E8B84B]"
              >
                {t('tutorial.title')}
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-xs text-[#F4EFE6]/65">
                {isTouch ? t('tutorial.subtitleTouch') : t('tutorial.subtitleDesktop')}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2.5 rounded-md border border-[#E8B84B]/20 bg-[#0B1320]/65 p-3">
              <Move className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F4EFE6]">
                  {t('tutorial.moveTitle')}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#F4EFE6]/70">
                  {isTouch
                    ? t('tutorial.moveTouch', { side: moveSide })
                    : t('tutorial.moveDesktop', { keys: moveKeysLabel })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-[#E8B84B]/20 bg-[#0B1320]/65 p-3">
              <Crosshair className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F4EFE6]">
                  {t('tutorial.aimTitle')}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#F4EFE6]/70">
                  {isTouch
                    ? t('tutorial.aimTouch', { side: aimSide })
                    : t('tutorial.aimDesktop', { keys: shootKeysLabel })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-[#E8B84B]/20 bg-[#0B1320]/65 p-3">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F4EFE6]">
                  {t('tutorial.dashTitle')}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#F4EFE6]/70">
                  {isTouch
                    ? t('tutorial.dashTouch')
                    : t('tutorial.dashDesktop', { keys: dashKeysLabel })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-[#5CE1FF]/25 bg-[#0B1320]/65 p-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4EFE6]">
                  <span>{t('tutorial.overdriveTitle')}</span>
                  <ShieldPlus className="h-3.5 w-3.5 text-[#7AE4FF]" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#F4EFE6]/70">
                  {t('tutorial.overdriveDesc')}
                </p>
              </div>
            </div>
          </div>

          {/* Disable Tutorial Option inside the same tab */}
          <button
            type="button"
            role="checkbox"
            aria-checked={disableFutureTutorial}
            onClick={onToggleDisableFuture}
            onMouseEnter={onHover}
            className={`flex w-full items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
              disableFutureTutorial
                ? 'border-[#E8B84B]/65 bg-[#E8B84B]/12'
                : 'border-[#E8B84B]/20 bg-[#0B1320]/55 hover:border-[#E8B84B]/45'
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-colors ${
                disableFutureTutorial
                  ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                  : 'border-[#F4EFE6]/40 bg-transparent text-transparent'
              }`}
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className="text-xs font-medium text-[#F4EFE6]/90">
              {t('tutorial.disableFuture')}
            </span>
          </button>
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 border-t border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-3 sm:px-5 flex justify-end">
          <button
            type="button"
            onClick={onConfirm}
            onMouseEnter={onHover}
            className="inline-flex h-10 w-full sm:w-auto items-center justify-center rounded-md bg-[#E8B84B] px-6 text-xs sm:text-sm font-semibold tracking-wide text-[#0B1320] transition-colors hover:bg-[#F3C966] cursor-pointer"
          >
            {t('tutorial.startCombat')}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
