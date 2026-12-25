import { memo, useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import { useI18n } from '../i18n';

interface RadioMessageProps {
  /** Texto já traduzido da fala. */
  text: string;
  hudScale?: number;
}

const TYPE_INTERVAL_MS = 22;

function RadioMessageInner({ text, hudScale = 1 }: RadioMessageProps) {
  const { t } = useI18n();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
    let n = 0;
    const id = window.setInterval(() => {
      n += 2;
      setShown(n);
      if (n >= text.length) window.clearInterval(id);
    }, TYPE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [text]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-ach-toast pointer-events-none absolute left-1/2 top-[22%] z-30 w-[min(34rem,72vw)] -translate-x-1/2 rounded-md border border-[#7AE4FF]/40 bg-[#0B1320]/80 px-3 py-2 shadow-lg"
      style={{ transform: `translateX(-50%) scale(${hudScale})`, transformOrigin: 'top center' }}
    >
      <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#7AE4FF]">
        <Radio className="h-3 w-3" aria-hidden="true" />
        {t('radio.label')}
      </div>
      <p className="mt-1 text-[12px] leading-snug text-[#F4EFE6]">
        {text.slice(0, shown)}
        <span className="invisible">{text.slice(shown)}</span>
      </p>
    </div>
  );
}

export const RadioMessage = memo(RadioMessageInner);
export default RadioMessage;
