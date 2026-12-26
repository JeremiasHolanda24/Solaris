import { CSSProperties, useRef } from 'react';
import { Check, Crosshair, Move, Mouse, Zap } from 'lucide-react';
import {
  DEFAULT_GAMEPLAY_SETTINGS,
  GameplaySettings,
  formatBindingPair,
  formatMovementLabel,
} from '../game/types';
import { useFocusTrap } from '../hooks/useFocusTrap';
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

function KeyCap({ children }: { children: string }) {
  return (
    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-[#E8B84B]/55 bg-[#132035] px-1.5 font-mono text-[10px] font-semibold leading-none text-[#F6DC93] shadow-[inset_0_-2px_0_rgba(0,0,0,0.45)]">
      {children}
    </span>
  );
}

function TouchHalfSchematic({
  side,
  mode,
}: {
  side: 'left' | 'right';
  mode: 'move' | 'aim';
}) {
  const isLeft = side === 'left';
  return (
    <div
      aria-hidden="true"
      className="relative flex h-11 w-20 shrink-0 overflow-hidden rounded border border-[#E8B84B]/35 bg-[#09101C]"
    >
      <div
        className={`flex h-full w-1/2 items-center justify-center ${
          isLeft ? 'bg-[#E8B84B]/22' : 'bg-transparent'
        }`}
      >
        {isLeft && mode === 'move' && (
          <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8B84B] bg-[#E8B84B]/20">
            <Move className="h-3.5 w-3.5 text-[#F6DC93]" />
          </div>
        )}
        {isLeft && mode === 'aim' && (
          <Crosshair className="h-5 w-5 text-[#F6DC93]" />
        )}
      </div>
      <div className="h-full w-px bg-[#E8B84B]/25" />
      <div
        className={`flex h-full w-1/2 items-center justify-center ${
          !isLeft ? 'bg-[#E8B84B]/22' : 'bg-transparent'
        }`}
      >
        {!isLeft && mode === 'move' && (
          <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8B84B] bg-[#E8B84B]/20">
            <Move className="h-3.5 w-3.5 text-[#F6DC93]" />
          </div>
        )}
        {!isLeft && mode === 'aim' && (
          <Crosshair className="h-5 w-5 text-[#F6DC93]" />
        )}
      </div>
    </div>
  );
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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open);

  if (!open) return null;

  const { mobileControls, keyboardControls } = gameplaySettings;
  const moveIsLeft = mobileControls.movePos.x < 0.5;
  const aimIsLeft = mobileControls.aimPos.x < 0.5;
  const moveSide = moveIsLeft ? t('side.leftLower') : t('side.rightLower');
  const aimSide = aimIsLeft ? t('side.leftLower') : t('side.rightLower');
  const moveKeysLabel = formatMovementLabel(keyboardControls, lang);
  const shootKeysLabel = formatBindingPair(keyboardControls.shoot, lang);
  const dashKeysLabel = formatBindingPair(keyboardControls.dash, lang);
  const dashPrimaryKey = dashKeysLabel.split('/')[0]?.trim() || dashKeysLabel;
  const shootPrimaryKey = shootKeysLabel.split('/')[0]?.trim() || shootKeysLabel;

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
      ref={dialogRef}
      className="animate-modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#0B1320]/80 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={backdropStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div
        className="pointer-events-none flex h-full w-full items-center justify-center"
        style={wrapperStyle}
      >
        <div className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/45 bg-[#101B2D] shadow-2xl">
          {/* Header */}
          <div className="shrink-0 border-b border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-2.5 sm:px-5">
            <h2
              id="tutorial-modal-title"
              className="font-display text-sm sm:text-base font-semibold tracking-[0.14em] text-[#E8B84B]"
            >
              {t('tutorial.title')}
            </h2>
            <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#F4EFE6]/60">
              {isTouch ? t('tutorial.subtitleTouch') : t('tutorial.subtitleDesktop')}
            </p>
          </div>

          {/* Visual Mini-Guide Grid */}
          <div className="min-h-0 flex-1 overflow-y-auto touch-pan-y px-4 py-3 sm:px-5">
            <div className="grid grid-cols-2 gap-2.5">
              {/* Move */}
              <div className="flex flex-col items-center justify-between gap-2 rounded-md border border-[#E8B84B]/22 bg-[#0B1320]/65 px-2.5 py-3 text-center">
                {isTouch ? (
                  <TouchHalfSchematic side={moveIsLeft ? 'left' : 'right'} mode="move" />
                ) : (
                  <div className="flex h-11 items-center justify-center gap-1" aria-hidden="true">
                    <KeyCap>{moveKeysLabel.includes('WASD') ? 'W' : '▲'}</KeyCap>
                    <KeyCap>{moveKeysLabel.includes('WASD') ? 'A' : '◀'}</KeyCap>
                    <KeyCap>{moveKeysLabel.includes('WASD') ? 'S' : '▼'}</KeyCap>
                    <KeyCap>{moveKeysLabel.includes('WASD') ? 'D' : '▶'}</KeyCap>
                  </div>
                )}
                <div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#F4EFE6]">
                    {t('tutorial.moveTitle')}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#F4EFE6]/62">
                    {isTouch
                      ? t('tutorial.moveTouchShort', { side: moveSide })
                      : t('tutorial.moveDesktopShort', { keys: moveKeysLabel })}
                  </div>
                </div>
              </div>

              {/* Aim & Fire */}
              <div className="flex flex-col items-center justify-between gap-2 rounded-md border border-[#E8B84B]/22 bg-[#0B1320]/65 px-2.5 py-3 text-center">
                {isTouch ? (
                  <TouchHalfSchematic side={aimIsLeft ? 'left' : 'right'} mode="aim" />
                ) : (
                  <div className="flex h-11 items-center justify-center gap-1.5" aria-hidden="true">
                    <div className="flex h-7 w-7 items-center justify-center rounded border border-[#E8B84B]/45 bg-[#132035]">
                      <Mouse className="h-4 w-4 text-[#F6DC93]" />
                    </div>
                    <span className="text-[10px] text-[#F4EFE6]/45">+</span>
                    <KeyCap>{shootPrimaryKey}</KeyCap>
                  </div>
                )}
                <div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#F4EFE6]">
                    {t('tutorial.aimTitle')}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#F4EFE6]/62">
                    {isTouch
                      ? t('tutorial.aimTouchShort', { side: aimSide })
                      : t('tutorial.aimDesktopShort', { keys: shootKeysLabel })}
                  </div>
                </div>
              </div>

              {/* Dash */}
              <div className="flex flex-col items-center justify-between gap-2 rounded-md border border-[#E8B84B]/22 bg-[#0B1320]/65 px-2.5 py-3 text-center">
                <div className="flex h-11 items-center justify-center gap-1.5" aria-hidden="true">
                  {isTouch ? (
                    <span className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E8B84B]/75 bg-[#E8B84B]/18 px-2.5 text-[10px] font-bold tracking-wider text-[#F6DC93]">
                      <Zap className="h-3.5 w-3.5" />
                      {t('tutorial.dashBtnLabel')}
                    </span>
                  ) : (
                    <>
                      <KeyCap>{dashPrimaryKey}</KeyCap>
                      <Zap className="h-4 w-4 text-[#F6DC93]" />
                    </>
                  )}
                </div>
                <div>
                  <div className="text-[11px] sm:text-xs font-semibold text-[#F4EFE6]">
                    {t('tutorial.dashTitle')}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#F4EFE6]/62">
                    {isTouch
                      ? t('tutorial.dashTouchShort')
                      : t('tutorial.dashDesktopShort', { keys: dashKeysLabel })}
                  </div>
                </div>
              </div>

              {/* Overdrive & Repair Visual Legend */}
              <div className="flex flex-col items-center justify-between gap-2 rounded-md border border-[#5CE1FF]/25 bg-[#0B1320]/65 px-2.5 py-3 text-center">
                <div className="flex h-11 items-center justify-center gap-4" aria-hidden="true">
                  {/* Golden Overdrive Spark SVG (matches in-game 4-point star) */}
                  <div className="flex flex-col items-center gap-0.5">
                    <svg viewBox="-14 -14 28 28" className="h-7 w-7">
                      <path
                        d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z"
                        fill="#E8B84B"
                        stroke="#FFFDF7"
                        strokeWidth="1"
                      />
                    </svg>
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-[#F6DC93]">
                      {t('tutorial.overdriveLabel')}
                    </span>
                  </div>
                  <div className="h-7 w-px bg-[#F4EFE6]/15" />
                  {/* Cyan Repair Core SVG (matches in-game ring + cross) */}
                  <div className="flex flex-col items-center gap-0.5">
                    <svg viewBox="-14 -14 28 28" className="h-7 w-7">
                      <circle
                        cx="0"
                        cy="0"
                        r="10"
                        fill="rgba(122,228,255,0.16)"
                        stroke="#7AE4FF"
                        strokeWidth="2"
                      />
                      <rect x="-2" y="-6" width="4" height="12" rx="1" fill="#E8FAFF" />
                      <rect x="-6" y="-2" width="12" height="4" rx="1" fill="#E8FAFF" />
                    </svg>
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-[#7AE4FF]">
                      {t('tutorial.repairLabel')}
                    </span>
                  </div>
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-[#F4EFE6]">
                  {t('tutorial.overdriveTitle')}
                </div>
              </div>
            </div>
          </div>

          {/* Footer: checkbox + CTA on a single compact row on landscape */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-[#E8B84B]/20 bg-[#0B1320]/70 px-4 py-2.5 sm:px-5">
            <button
              type="button"
              role="checkbox"
              aria-checked={disableFutureTutorial}
              onClick={onToggleDisableFuture}
              onMouseEnter={onHover}
              className="flex items-center gap-2 text-left cursor-pointer group"
            >
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-colors ${
                  disableFutureTutorial
                    ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                    : 'border-[#F4EFE6]/40 bg-transparent text-transparent group-hover:border-[#E8B84B]/70'
                }`}
              >
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
              <span className="text-[11px] font-medium text-[#F4EFE6]/82">
                {t('tutorial.disableFuture')}
              </span>
            </button>

            <button
              type="button"
              onClick={onConfirm}
              onMouseEnter={onHover}
              className="inline-flex h-10 w-full sm:w-auto shrink-0 items-center justify-center rounded-md bg-[#E8B84B] px-6 text-xs sm:text-sm font-semibold tracking-wide text-[#0B1320] transition-colors hover:bg-[#F3C966] cursor-pointer"
            >
              {t('tutorial.startCombat')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
