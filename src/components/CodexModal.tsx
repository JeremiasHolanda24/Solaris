import { CSSProperties, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { LORE_ENTRIES, type LoreEntry, getLoreText } from '../data/lore';
import { loadHangarData } from '../game/hangar';
import { loadStats } from '../game/stats';
import { ENEMY_TYPE_INDEX } from '../game/types';
import { handleTabListKeyDown, useFocusTrap } from '../hooks/useFocusTrap';
import { useI18n } from '../i18n';

interface CodexModalProps {
  open: boolean;
  hudScale?: number;
  hudOpacity?: number;
  hudMargin?: number;
  onClose: () => void;
  onHover: () => void;
}

type CodexTab = 'mission' | 'sentinels';

function isEntryUnlocked(
  entry: LoreEntry,
  unlockedShips: Set<string>,
  killsByType: number[],
  bestWave: number,
  totalBosses: number,
  totalMainBosses: number
): boolean {
  switch (entry.id) {
    case 'solaris-mission':
    case 'astrolabe-belt':
    case 'sentinel-scout':
      return true;
    case 'ship-vespa':
      return unlockedShips.has('VESPA');
    case 'ship-bastilha':
      return unlockedShips.has('BASTILHA');
    case 'ship-prisma':
      return unlockedShips.has('PRISMA');
    case 'sentinel-striker':
      return (killsByType[ENEMY_TYPE_INDEX.STRIKER] ?? 0) > 0 || bestWave >= 2;
    case 'sentinel-bastion':
      return (killsByType[ENEMY_TYPE_INDEX.BASTION] ?? 0) > 0 || bestWave >= 4;
    case 'sentinel-splitter':
      return (killsByType[ENEMY_TYPE_INDEX.SPLITTER] ?? 0) > 0 || bestWave >= 6;
    case 'sentinel-wraith':
      return (killsByType[ENEMY_TYPE_INDEX.WRAITH] ?? 0) > 0 || bestWave >= 11;
    case 'sentinel-lancer':
      return (killsByType[ENEMY_TYPE_INDEX.LANCER] ?? 0) > 0 || bestWave >= 11;
    case 'sentinel-aegis':
      return (killsByType[ENEMY_TYPE_INDEX.AEGIS] ?? 0) > 0 || bestWave >= 11;
    case 'sentinel-prism':
      return (killsByType[ENEMY_TYPE_INDEX.PRISM] ?? 0) > 0 || bestWave >= 11;
    case 'boss-sentinel':
      return totalBosses >= 1 || bestWave >= 5;
    case 'boss-reaper':
      return totalBosses >= 2 || bestWave >= 15;
    case 'boss-prism-mother':
      return totalBosses >= 3 || bestWave >= 25;
    case 'boss-dreadnought':
      return totalMainBosses >= 1 || bestWave >= 10;
    case 'boss-hydra':
      return totalMainBosses >= 2 || bestWave >= 20;
    case 'boss-eclipse':
      return totalMainBosses >= 3 || bestWave >= 30;
    default:
      return true;
  }
}

export function CodexModal({
  open,
  hudScale = 1,
  hudOpacity = 1,
  hudMargin = 0,
  onClose,
  onHover,
}: CodexModalProps) {
  const { lang, t } = useI18n();
  const [codexTab, setCodexTab] = useState<CodexTab>('mission');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open);

  const unlockMap = useMemo(() => {
    const stats = loadStats();
    const hangar = loadHangarData();
    const unlockedShips = new Set<string>(hangar.unlockedShips);
    const killsByType = stats.killsByType ?? [];
    const map = new Map<string, boolean>();
    for (let i = 0; i < LORE_ENTRIES.length; i++) {
      const entry = LORE_ENTRIES[i];
      map.set(
        entry.id,
        isEntryUnlocked(
          entry,
          unlockedShips,
          killsByType,
          stats.bestWave,
          stats.totalBossesDefeated,
          stats.totalMainBossesDefeated ?? 0
        )
      );
    }
    return map;
  }, [open]);

  if (!open) return null;

  const entries = LORE_ENTRIES.filter((entry) => entry.category === codexTab);
  const unlockedCount = Array.from(unlockMap.values()).filter(Boolean).length;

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
      aria-labelledby="codex-modal-title"
      style={backdropStyle}
      className="animate-modal-backdrop fixed inset-0 z-40 flex items-center justify-center bg-[#0B1320]/82 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
    >
      <div className="flex h-full w-full items-center justify-center" style={wrapperStyle}>
        <div className="animate-modal-panel flex max-h-[94%] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/35 bg-[#101B2D] p-4 sm:p-6 shadow-2xl">
          {/* Header — matches Registro de Bordo */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E8B84B]/18 pb-3 sm:pb-4">
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#F4EFE6]/75 transition-colors duration-150 hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('common.back')}
            </button>
            <h2
              id="codex-modal-title"
              className="font-display text-sm sm:text-lg font-semibold tracking-[0.12em] sm:tracking-[0.14em] text-[#F4EFE6] text-center truncate"
            >
              {t('codex.title')}
            </h2>
            <div className="w-12 sm:w-16 shrink-0 text-right font-mono text-[11px] font-semibold text-[#E8B84B]/85 tabular-nums">
              {unlockedCount}/{LORE_ENTRIES.length}
            </div>
          </div>

          {/* Segmented Filter Tabs — matches Registro de Bordo */}
          <div
            role="tablist"
            aria-label={t('codex.title')}
            onKeyDown={(e) =>
              handleTabListKeyDown(
                e,
                ['mission', 'sentinels'] as const,
                codexTab,
                setCodexTab
              )
            }
            className="mt-3 sm:mt-4 grid shrink-0 grid-cols-2 gap-1 rounded-md bg-[#0B1320] p-1 border border-[#E8B84B]/18"
          >
            <button
              type="button"
              role="tab"
              aria-selected={codexTab === 'mission'}
              tabIndex={codexTab === 'mission' ? 0 : -1}
              onClick={() => setCodexTab('mission')}
              onMouseEnter={onHover}
              className={`h-9 sm:h-10 rounded-sm text-xs font-semibold tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer ${
                codexTab === 'mission'
                  ? 'bg-[#E8B84B] text-[#0B1320]'
                  : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
              }`}
            >
              {t('lore.tabMission')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codexTab === 'sentinels'}
              tabIndex={codexTab === 'sentinels' ? 0 : -1}
              onClick={() => setCodexTab('sentinels')}
              onMouseEnter={onHover}
              className={`h-9 sm:h-10 rounded-sm text-xs font-semibold tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer ${
                codexTab === 'sentinels'
                  ? 'bg-[#E8B84B] text-[#0B1320]'
                  : 'text-[#F4EFE6]/70 hover:text-[#F4EFE6]'
              }`}
            >
              {t('lore.tabSentinels')}
            </button>
          </div>

          {/* Scrollable Codex Entries — matches Registro de Bordo */}
          <div className="mt-3 sm:mt-4 min-h-0 flex-1 space-y-3 sm:space-y-4 overflow-y-auto pr-1 touch-pan-y">
            {entries.map((entry) => {
              const unlocked = Boolean(unlockMap.get(entry.id));
              const title = unlocked ? getLoreText(entry.title, lang) : t('codex.lockedEntry');
              return (
                <article
                  key={entry.id}
                  className="flex gap-3 sm:gap-4 border-b border-[#E8B84B]/12 pb-3 sm:pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex h-14 w-14 sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#E8B84B]/25 bg-[#0B1320]">
                    {unlocked ? (
                      <img
                        src={entry.imageSrc}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className={
                          entry.imageSrc.endsWith('.webp')
                            ? 'h-full w-full object-contain p-1'
                            : 'h-full w-full object-cover'
                        }
                      />
                    ) : (
                      <Lock className="h-6 w-6 text-[#F4EFE6]/32" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold tracking-wide text-[#F4EFE6]">
                      {title}
                    </h3>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-[#E8B84B]/80">
                      {unlocked ? getLoreText(entry.classification, lang) : t('codex.lockedLabel')}
                    </p>
                    <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-[#F4EFE6]/75">
                      {unlocked ? getLoreText(entry.summary, lang) : t('codex.lockedHint')}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
