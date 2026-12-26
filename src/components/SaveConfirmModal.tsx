import { CSSProperties, memo, useEffect, useRef } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useI18n } from '../i18n';

interface SaveConfirmModalProps {
  open: boolean;
  mode: 'load' | 'new';
  hudScale: number;
  hudOpacity?: number;
  hudMargin?: number;
  onConfirm: () => void;
  onCancel: () => void;
  onHover: () => void;
}

export const SaveConfirmModal = memo(function SaveConfirmModal({
  open,
  mode,
  hudScale,
  hudOpacity = 1,
  hudMargin = 0,
  onConfirm,
  onCancel,
  onHover,
}: SaveConfirmModalProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    confirmBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.code === 'Enter') {
        const target = e.target;
        if (target instanceof HTMLButtonElement) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onConfirm();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, onCancel, onConfirm]);

  if (!open) return null;

  const isLoad = mode === 'load';
  const title = isLoad ? t('save.confirmLoadTitle') : t('save.confirmNewTitle');
  const body = isLoad ? t('save.confirmLoadBody') : t('save.confirmNewBody');
  const confirmLabel = isLoad ? t('save.load') : t('save.confirmAction');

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
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-confirm-title"
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#060B14]/86 pl-[calc(max(1rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(1rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(1rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(1rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={backdropStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="pointer-events-none flex h-full w-full items-center justify-center" style={wrapperStyle}>
      <div
        className="animate-modal-panel pointer-events-auto w-full max-w-sm rounded-lg border border-[#E8B84B]/40 bg-[#101B2D] p-5 sm:p-6 text-center shadow-2xl"
      >
        <h2
          id="save-confirm-title"
          className="font-display text-lg sm:text-xl font-semibold tracking-[0.14em] text-[#F4EFE6]"
        >
          {title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#F4EFE6]/78">{body}</p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            onMouseEnter={onHover}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-[#E8B84B]/30 bg-transparent px-4 text-sm font-medium text-[#F4EFE6]/85 transition-colors duration-150 hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            onMouseEnter={onHover}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md bg-[#E8B84B] px-4 text-sm font-semibold text-[#0B1320] transition-colors duration-150 hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
});
