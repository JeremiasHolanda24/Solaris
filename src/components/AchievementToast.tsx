import { memo } from 'react';
import { Award } from 'lucide-react';
import { AchievementId } from '../game/types';
import { TranslationKey, useI18n } from '../i18n';

interface AchievementToastProps {
  achievementId: AchievementId;
}

function AchievementToastInner({ achievementId }: AchievementToastProps) {
  const { t } = useI18n();
  const nameKey = `ach.${achievementId}.name` as TranslationKey;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-ach-toast pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-2.5 rounded-md border border-[#E8B84B]/60 bg-[#101B2D] px-3.5 py-2 shadow-xl"
    >
      <Award className="h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
      <div className="min-w-0 leading-tight">
        <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#7AE4FF]">
          {t('ach.toastLabel')}
        </div>
        <div className="text-xs font-semibold text-[#F4EFE6] truncate">{t(nameKey)}</div>
      </div>
    </div>
  );
}

export const AchievementToast = memo(AchievementToastInner);
export default AchievementToast;
