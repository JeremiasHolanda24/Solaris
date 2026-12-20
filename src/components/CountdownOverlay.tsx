import { memo } from 'react';
import { useI18n } from '../i18n';

interface CountdownOverlayProps {
  countdown: number;
  wave: number;
  hudScale: number;
}

export const CountdownOverlay = memo(function CountdownOverlay({
  countdown,
  wave,
  hudScale,
}: CountdownOverlayProps) {
  const { t } = useI18n();
  if (countdown <= 0) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center bg-[#060B14]/42"
    >
      <div
        className="flex flex-col items-center gap-2 rounded-lg border border-[#E8B84B]/40 bg-[#0B1422]/92 px-8 py-5 text-center shadow-2xl"
        style={{ zoom: hudScale }}
      >
        <span className="font-display text-xs sm:text-sm font-medium tracking-[0.18em] text-[#E8B84B] uppercase">
          {t('hud.wave', { wave })}
        </span>
        <span className="text-sm sm:text-base font-medium tracking-wide text-[#F4EFE6]/85">
          {t('save.prepare')}
        </span>
        <span
          aria-atomic="true"
          className="font-mono text-5xl sm:text-6xl font-bold leading-none text-[#F4EFE6] tabular-nums"
        >
          {countdown}
        </span>
      </div>
    </div>
  );
});
