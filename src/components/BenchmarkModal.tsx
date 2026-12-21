import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Gauge, Play, RotateCcw, X } from 'lucide-react';
import {
  BENCHMARK_BOSS_DISPLAY_NAMES,
  BENCHMARK_BOSS_LIST,
  BENCHMARK_DIAGNOSTIC_SCENE_SEC,
  BENCHMARK_ISOLATION_SCENE_SEC,
  BENCHMARK_SHIP_DISPLAY_NAMES,
  BENCHMARK_TOTAL_SEC,
  BenchmarkGrade,
  BenchmarkPassDelta,
  BenchmarkPassResult,
  BenchmarkProgress,
  BenchmarkQualityChoice,
  BenchmarkRunReport,
  DiagnosticBenchmarkReport,
  DiagnosticProgress,
  IsolationBenchmarkReport,
  IsolationProgress,
  computeOverallReportScore,
  findPreviousPassDelta,
  formatBenchmarkCause,
  formatBenchmarkClipboardText,
  formatDiagnosticClipboardText,
  formatIsolationClipboardText,
  getBenchmarkQualities,
} from '../game/benchmark';
import { EffectiveQuality, FpsLimit } from '../game/types';
import { useI18n } from '../i18n';

export type BenchmarkViewState = 'closed' | 'setup' | 'running' | 'results' | 'aborted';

interface BenchmarkModalProps {
  view: BenchmarkViewState;
  selection: BenchmarkQualityChoice;
  effectiveQuality: EffectiveQuality;
  fpsLimit: FpsLimit;
  hudScale: number;
  hudOpacity?: number;
  hudMargin?: number;
  progress: BenchmarkProgress | null;
  report: BenchmarkRunReport | null;
  history: BenchmarkRunReport[];
  isolationProgress: IsolationProgress | null;
  isolationReport: IsolationBenchmarkReport | null;
  diagnosticProgress: DiagnosticProgress | null;
  diagnosticReport: DiagnosticBenchmarkReport | null;
  abortReason: 'cancelled' | 'hidden';
  onSelectQuality: (choice: BenchmarkQualityChoice) => void;
  onStart: () => void;
  onStartIsolation: () => void;
  onStartDiagnostic: () => void;
  onCancelRunning: () => void;
  onRetry: () => void;
  onClose: () => void;
  onHover: () => void;
}

function gradeTextColor(grade: BenchmarkGrade): string {
  switch (grade) {
    case 'A':
      return 'text-[#4ADE80]';
    case 'B':
      return 'text-[#3EC1B0]';
    case 'C':
      return 'text-[#FACC15]';
    case 'D':
      return 'text-[#F87171]';
  }
}

function formatSigned(val: number, decimals: number, locale: 'pt-BR' | 'en-US'): string {
  const absFormatted = Math.abs(val).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (val > 0) return `+${absFormatted}`;
  if (val < 0) return `−${absFormatted}`;
  return absFormatted;
}

function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => execCommandCopy(text));
  }
  return Promise.resolve(execCommandCopy(text));
}

function execCommandCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

function DeltaSummary({
  delta,
  locale,
  vsPrevLabel,
  worstUnitLabel,
}: {
  delta: BenchmarkPassDelta | null;
  locale: 'pt-BR' | 'en-US';
  vsPrevLabel: string;
  worstUnitLabel: string;
}) {
  if (!delta) return null;
  const fpsGood = delta.avgFpsDelta > 0.05;
  const fpsBad = delta.avgFpsDelta < -0.05;
  const worstGood = delta.worstFrameMsDelta < -0.5;
  const worstBad = delta.worstFrameMsDelta > 0.5;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums text-[#F4EFE6]/70">
      <span className="text-[#F4EFE6]/50 font-sans">{vsPrevLabel}:</span>
      <span
        className={
          fpsGood ? 'text-[#4ADE80]' : fpsBad ? 'text-[#F87171]' : 'text-[#F4EFE6]/75'
        }
      >
        {formatSigned(delta.avgFpsDelta, 1, locale)} FPS
      </span>
      <span aria-hidden="true" className="text-[#F4EFE6]/30">
        ·
      </span>
      <span
        className={
          worstGood ? 'text-[#4ADE80]' : worstBad ? 'text-[#F87171]' : 'text-[#F4EFE6]/75'
        }
      >
        {formatSigned(delta.worstFrameMsDelta, 1, locale)} {worstUnitLabel}
      </span>
    </div>
  );
}

export function BenchmarkModal({
  view,
  selection,
  effectiveQuality,
  fpsLimit,
  hudScale,
  hudOpacity = 1,
  hudMargin = 0,
  progress,
  report,
  history,
  isolationProgress,
  isolationReport,
  diagnosticProgress,
  diagnosticReport,
  abortReason,
  onSelectQuality,
  onStart,
  onStartIsolation,
  onStartDiagnostic,
  onCancelRunning,
  onRetry,
  onClose,
  onHover,
}: BenchmarkModalProps) {
  const { lang, numberLocale, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopied(false);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [view, report, isolationReport, diagnosticReport]);

  useEffect(() => {
    if (view === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (view === 'running') {
          onCancelRunning();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, onCancelRunning, onClose]);

  const handleCopy = useCallback(async () => {
    const text = diagnosticReport
      ? formatDiagnosticClipboardText(diagnosticReport, lang)
      : isolationReport
        ? formatIsolationClipboardText(isolationReport, lang)
        : report
          ? formatBenchmarkClipboardText(report, lang)
          : null;
    if (!text) return;
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2200);
    }
  }, [diagnosticReport, isolationReport, lang, report]);

  if (view === 'closed') return null;

  const uiScale = Math.max(0.85, Math.min(1.18, hudScale));
  const modalScale = Math.max(0.85, Math.min(1.15, hudScale));
  const invScalePct = modalScale > 1 ? `${(100 / modalScale).toFixed(2)}%` : undefined;
  const modalBackdropClass =
    'pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]';
  const modalBackdropStyle: CSSProperties | undefined =
    hudMargin > 0 ? ({ '--hud-margin': `${hudMargin}px` } as CSSProperties) : undefined;
  const modalWrapperStyle: CSSProperties | undefined =
    hudOpacity < 1 || modalScale !== 1
      ? {
          ...(hudOpacity < 1 ? { opacity: hudOpacity } : {}),
          ...(modalScale !== 1
            ? {
                transform: `scale(${modalScale})`,
                transformOrigin: 'center center',
                ...(invScalePct ? { width: invScalePct, height: invScalePct } : {}),
              }
            : {}),
        }
      : undefined;

  const formatNum = (val: number, decimals: number) =>
    val.toLocaleString(numberLocale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  const qualityLabel = (q: EffectiveQuality) => t(`quality.short.${q}`);

  // Ultra-lightweight overlay while running (<= 2 Hz updates, compositor-only bar, >= 44 px cancel)
  if (view === 'running') {
    if (diagnosticProgress) {
      const sceneIdx = diagnosticProgress.sceneIndex + 1;
      const sceneCount = diagnosticProgress.sceneCount;
      const totalSec = diagnosticProgress.totalSec || BENCHMARK_DIAGNOSTIC_SCENE_SEC;
      const elapsedSec = diagnosticProgress.elapsedSec;
      const ratio = Math.max(0, Math.min(1, totalSec > 0 ? elapsedSec / totalSec : 0));

      // Scenes 0, 1, 2, 4: ONLY a bare 2px top progress bar — NO backdrop-blur, NO CSS animation, NO HTML layers over canvas
      if (diagnosticProgress.hideHud) {
        return (
          <div
            role="progressbar"
            aria-label={t('bench.diagTitle')}
            aria-valuenow={Math.round(ratio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[#132035]"
          >
            <div
              className="h-full origin-left bg-[#3EC1B0]"
              style={{ transform: `scaleX(${ratio})` }}
            />
          </div>
        );
      }

      const sceneText = t(`bench.diag.${diagnosticProgress.scene}`);
      const qText = qualityLabel(diagnosticProgress.quality);

      return (
        <div
          role="region"
          aria-label={t('bench.diagTitle')}
          className="pointer-events-none absolute inset-x-0 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
        >
          <div
            style={{ transform: `scale(${uiScale})`, transformOrigin: 'bottom center' }}
            className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-md border border-[#3EC1B0]/45 bg-[#0B1320]/90 px-3.5 py-2 shadow-xl"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs text-[#F4EFE6]">
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <span className="text-[#3EC1B0]">
                    {t('bench.isolationSceneLabel', { current: sceneIdx, total: sceneCount })}
                  </span>
                  <span aria-hidden="true" className="text-[#F4EFE6]/35">
                    ·
                  </span>
                  <span>{qText}</span>
                  <span aria-hidden="true" className="text-[#F4EFE6]/35">
                    ·
                  </span>
                  <span className="text-[#F4EFE6]/85">{sceneText}</span>
                </div>
                <span className="font-mono text-[11px] text-[#3EC1B0] tabular-nums whitespace-nowrap">
                  {Math.floor(elapsedSec)}/{totalSec} s
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-xs bg-[#132035]">
                <div
                  className="h-full w-full origin-left bg-[#3EC1B0]"
                  style={{ transform: `scaleX(${ratio})` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onCancelRunning}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#F4EFE6] hover:border-[#E85D4A] hover:text-[#FF7B66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      );
    }

    if (isolationProgress) {
      const sceneIdx = isolationProgress.sceneIndex + 1;
      const sceneCount = isolationProgress.sceneCount;
      const totalSec = isolationProgress.totalSec || BENCHMARK_ISOLATION_SCENE_SEC;
      const elapsedSec = isolationProgress.elapsedSec;
      const ratio = Math.max(0, Math.min(1, totalSec > 0 ? elapsedSec / totalSec : 0));
      const sceneText = t(`bench.isolation.${isolationProgress.scene}`);
      const qText = qualityLabel(isolationProgress.quality);

      return (
        <div
          role="region"
          aria-label={t('bench.isolationTitle')}
          className="pointer-events-none absolute inset-x-0 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
        >
          <div
            style={{ transform: `scale(${uiScale})`, transformOrigin: 'bottom center' }}
            className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-md border border-[#3EC1B0]/45 bg-[#0B1320]/90 px-3.5 py-2 shadow-xl"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs text-[#F4EFE6]">
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <span className="text-[#3EC1B0]">
                    {t('bench.isolationSceneLabel', { current: sceneIdx, total: sceneCount })}
                  </span>
                  <span aria-hidden="true" className="text-[#F4EFE6]/35">
                    ·
                  </span>
                  <span>{qText}</span>
                  <span aria-hidden="true" className="text-[#F4EFE6]/35">
                    ·
                  </span>
                  <span className="text-[#F4EFE6]/85">{sceneText}</span>
                </div>
                <span className="font-mono text-[11px] text-[#3EC1B0] tabular-nums whitespace-nowrap">
                  {Math.floor(elapsedSec)}/{totalSec} s
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-xs bg-[#132035]">
                <div
                  className="h-full w-full origin-left bg-[#3EC1B0] transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${ratio})` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onCancelRunning}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#F4EFE6] transition-colors hover:border-[#E85D4A] hover:text-[#FF7B66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      );
    }

    const p = progress;
    const passIdx = p ? p.passIndex + 1 : 1;
    const passCount = p ? p.passCount : 1;
    const totalSec = p ? p.totalSec : BENCHMARK_TOTAL_SEC;
    const elapsedSec = p ? p.elapsedSec : 0;
    const ratio = Math.max(0, Math.min(1, totalSec > 0 ? elapsedSec / totalSec : 0));
    const basePhaseText = p ? t(`bench.phase.${p.phase}`) : t('bench.phase.warmup');
    const bossLabel =
      p?.bossKind && BENCHMARK_BOSS_DISPLAY_NAMES[p.bossKind]
        ? BENCHMARK_BOSS_DISPLAY_NAMES[p.bossKind][lang === 'pt' ? 'pt' : 'en']
        : null;
    const shipLabel = p?.shipId ? BENCHMARK_SHIP_DISPLAY_NAMES[p.shipId] : null;
    const phaseText = bossLabel ? `${basePhaseText} (${bossLabel})` : basePhaseText;
    const qText = p ? qualityLabel(p.quality) : qualityLabel(effectiveQuality);

    return (
      <div
        role="region"
        aria-label={t('bench.title')}
        className="pointer-events-none absolute inset-x-0 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
      >
        <div
          style={{ transform: `scale(${uiScale})`, transformOrigin: 'bottom center' }}
          className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-md border border-[#E8B84B]/40 bg-[#0B1320]/90 px-3.5 py-2 shadow-xl"
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs text-[#F4EFE6]">
              <div className="flex items-center gap-1.5 font-medium truncate">
                <span className="text-[#E8B84B]">{t('bench.passLabel', { current: passIdx, total: passCount })}</span>
                <span aria-hidden="true" className="text-[#F4EFE6]/35">
                  ·
                </span>
                <span>{qText}</span>
                <span aria-hidden="true" className="text-[#F4EFE6]/35">
                  ·
                </span>
                <span className="text-[#F4EFE6]/80">{phaseText}</span>
                {shipLabel && (
                  <>
                    <span aria-hidden="true" className="text-[#F4EFE6]/35">
                      ·
                    </span>
                    <span className="text-[#7AE4FF]/90">{shipLabel}</span>
                  </>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#E8B84B] tabular-nums whitespace-nowrap">
                {Math.floor(elapsedSec)}/{totalSec} s
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-xs bg-[#132035]">
              <div
                className="h-full w-full origin-left bg-[#E8B84B] transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${ratio})` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onCancelRunning}
            onMouseEnter={onHover}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#F4EFE6] transition-colors hover:border-[#E85D4A] hover:text-[#FF7B66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    );
  }

  if (view === 'setup') {
    const qualitiesCount = getBenchmarkQualities(selection, effectiveQuality).length;
    const estSeconds = qualitiesCount * BENCHMARK_TOTAL_SEC;
    const currentQualityText = qualityLabel(effectiveQuality);
    const fpsLimitText = fpsLimit === 0 ? t('settings.fpsAuto') : `${fpsLimit} FPS`;

    const choices: Array<{ value: BenchmarkQualityChoice; label: string }> = [
      { value: 'current', label: t('bench.qualityCurrent', { level: currentQualityText }) },
      { value: 'high', label: t('bench.qualityHigh') },
      { value: 'medium', label: t('bench.qualityMedium') },
      { value: 'low', label: t('bench.qualityLow') },
      { value: 'all', label: t('bench.qualityAll') },
    ];

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="benchmark-setup-title"
        style={modalBackdropStyle}
        className={`animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/82 ${modalBackdropClass}`}
      >
        <div
          className="pointer-events-none flex h-full w-full items-center justify-center"
          style={modalWrapperStyle}
        >
        <div
          className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#E8B84B]/35 bg-[#101B2D] shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[#E8B84B]/18 px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Gauge className="h-5 w-5 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <h2
                id="benchmark-setup-title"
                className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] text-[#F4EFE6] truncate"
              >
                {t('bench.title')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              aria-label={t('bench.close')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#F4EFE6]/70 transition-colors hover:bg-[#132035] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y px-4 py-4 sm:px-6">
            <p className="text-xs sm:text-sm leading-relaxed text-[#F4EFE6]/82">
              {t('bench.desc')}
            </p>

            <div className="flex items-start gap-2.5 rounded-md border border-[#E8B84B]/28 bg-[#132035]/90 px-3.5 py-2.5 text-xs leading-relaxed text-[#F4EFE6]/85">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B84B]" aria-hidden="true" />
              <span>{t('bench.warning')}</span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#F4EFE6]/90">
                {t('bench.qualityLabel')}
              </div>
              <div role="group" aria-label={t('bench.qualityLabel')} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {choices.map((opt) => {
                  const active = selection === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectQuality(opt.value)}
                      onMouseEnter={onHover}
                      className={`min-h-[44px] rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer ${
                        opt.value === 'all' ? 'col-span-2 sm:col-span-2' : ''
                      } ${
                        active
                          ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320]'
                          : 'border-[#E8B84B]/25 bg-[#0B1320]/70 text-[#F4EFE6]/80 hover:border-[#E8B84B]/60 hover:text-[#F4EFE6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8B84B]/15 pt-3 text-xs text-[#F4EFE6]/75">
              <div>
                <span className="text-[#F4EFE6]/55">{t('bench.fpsLimitLabel')}: </span>
                <span className="font-mono font-semibold text-[#F4EFE6] tabular-nums">
                  {fpsLimitText}
                </span>
              </div>
              <div className="font-mono text-[#E8B84B] tabular-nums">
                {t('bench.durationNote', { seconds: estSeconds })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E8B84B]/15 pt-3">
              <div className="min-w-0 flex-1 text-[11px] leading-snug text-[#F4EFE6]/65">
                {t('bench.isolationHint')}
              </div>
              <button
                type="button"
                onClick={onStartIsolation}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[#3EC1B0]/45 bg-[#102636] px-3.5 text-xs font-semibold text-[#7AE4FF] transition-colors hover:border-[#7AE4FF] hover:bg-[#143044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EC1B0] whitespace-nowrap cursor-pointer"
              >
                {t('bench.isolationBtn')}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E8B84B]/15 pt-3">
              <div className="min-w-0 flex-1 text-[11px] leading-snug text-[#F4EFE6]/65">
                {t('bench.diagHint')}
              </div>
              <button
                type="button"
                onClick={onStartDiagnostic}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-[#E8B84B]/45 bg-[#1A2438] px-3.5 text-xs font-semibold text-[#F6D379] transition-colors hover:border-[#E8B84B] hover:bg-[#23314A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
              >
                {t('bench.diagBtn')}
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#E8B84B]/18 bg-[#0D1626] px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#E8B84B]/30 px-4 text-xs font-medium text-[#F4EFE6]/85 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={onStart}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#E8B84B] px-6 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t('bench.start')}</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  if (view === 'aborted') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="benchmark-aborted-title"
        style={modalBackdropStyle}
        className={`animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/84 ${modalBackdropClass}`}
      >
        <div
          className="pointer-events-none flex h-full w-full items-center justify-center"
          style={modalWrapperStyle}
        >
        <div className="animate-modal-panel pointer-events-auto max-h-[94%] w-full max-w-md overflow-y-auto touch-pan-y rounded-lg border border-[#E85D4A]/45 bg-[#101B2D] p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center gap-2.5 text-[#FF7B66]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2
              id="benchmark-aborted-title"
              className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] text-[#F4EFE6]"
            >
              {t('bench.abortedTitle')}
            </h2>
          </div>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#F4EFE6]/80">
            {abortReason === 'hidden' ? t('bench.abortedHidden') : t('bench.abortedGeneric')}
          </p>

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#E8B84B]/30 px-4 text-xs font-medium text-[#F4EFE6]/85 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {t('bench.close')}
            </button>
            <button
              type="button"
              onClick={onRetry}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#E8B84B] px-5 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('bench.retry')}</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Isolation Benchmark Results View
  if (isolationReport && isolationReport.scenes.length > 0) {
    const meta = isolationReport.meta;
    const formattedIsoDate = (() => {
      try {
        return new Date(isolationReport.timestampIso).toLocaleString(numberLocale, {
          dateStyle: 'short',
          timeStyle: 'short',
        });
      } catch {
        return isolationReport.timestampIso;
      }
    })();

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="benchmark-results-title"
        style={modalBackdropStyle}
        className={`animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/84 ${modalBackdropClass}`}
      >
        <div
          className="pointer-events-none flex h-full w-full items-center justify-center"
          style={modalWrapperStyle}
        >
        <div
          className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#3EC1B0]/40 bg-[#101B2D] shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E8B84B]/18 px-4 py-3 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2
                id="benchmark-results-title"
                className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] text-[#F4EFE6] truncate"
              >
                {t('bench.isolationTitle')}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#F4EFE6]/60 font-mono tabular-nums">
                <span>v{isolationReport.appVersion}</span>
                <span aria-hidden="true">·</span>
                <span>{formattedIsoDate}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {qualityLabel(isolationReport.quality)} ({isolationReport.canvasWidth}×
                  {isolationReport.canvasHeight})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              aria-label={t('bench.close')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#F4EFE6]/70 transition-colors hover:bg-[#132035] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y px-4 py-4 sm:px-6">
            <p className="text-xs text-[#F4EFE6]/75">{t('bench.isolationHint')}</p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E8B84B]/25 text-[#F4EFE6]/65">
                    <th className="py-2 pr-3 font-medium">{t('bench.isolationColScene')}</th>
                    <th className="px-2 py-2 font-medium">{t('bench.avgFps')}</th>
                    <th className="px-2 py-2 font-medium">{t('bench.low1Fps')}</th>
                    <th className="px-2 py-2 font-medium">p95</th>
                    <th className="px-2 py-2 font-medium">{t('bench.worstFrame')}</th>
                    <th className="pl-2 py-2 font-medium text-right">Upd / Ren</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8B84B]/12 font-mono text-[11px] sm:text-xs">
                  {isolationReport.scenes.map((s) => (
                    <tr key={s.scene}>
                      <td className="py-2.5 pr-3 font-sans font-medium text-[#F4EFE6]">
                        {t(`bench.isolation.${s.scene}`)}
                      </td>
                      <td className="px-2 py-2.5 font-semibold text-[#7AE4FF]">
                        {formatNum(s.avgFps, 1)}
                      </td>
                      <td className="px-2 py-2.5 text-[#F4EFE6]/85">
                        {formatNum(s.low1Fps, 1)}
                      </td>
                      <td className="px-2 py-2.5 text-[#F4EFE6]/85">
                        {formatNum(s.p95Ms, 1)} ms
                      </td>
                      <td className="px-2 py-2.5 text-[#F4EFE6]/90">
                        {formatNum(s.worstFrameMs, 1)} ms{' '}
                        <span className="text-[#F4EFE6]/50">
                          ({formatBenchmarkCause(s.worstFrameCause, lang)})
                        </span>
                      </td>
                      <td className="pl-2 py-2.5 text-right text-[#F4EFE6]/75">
                        {formatNum(s.avgUpdateMs, 2)} / {formatNum(s.avgRenderMs, 2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1 border-t border-[#E8B84B]/18 pt-3 text-[11px] text-[#F4EFE6]/65">
              <div className="font-semibold text-[#F4EFE6]/85">{t('bench.deviceInfo')}</div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
                <span>{meta.userAgentSummary}</span>
                <span aria-hidden="true">·</span>
                <span>{meta.hardwareConcurrency ?? '?'} cores</span>
                <span aria-hidden="true">·</span>
                <span>
                  {meta.screenWidth}×{meta.screenHeight} (DPR {meta.devicePixelRatio})
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E8B84B]/18 bg-[#0D1626] px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => void handleCopy()}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? t('bench.copied') : t('bench.copy')}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onStartIsolation}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/30 px-4 text-xs font-medium text-[#F4EFE6]/85 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('bench.retry')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#E8B84B] px-5 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
              >
                {t('bench.close')}
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Diagnostic Benchmark Results View
  if (diagnosticReport && diagnosticReport.scenes.length > 0) {
    const meta = diagnosticReport.meta;
    const env = diagnosticReport.env;
    const formattedDiagDate = (() => {
      try {
        return new Date(diagnosticReport.timestampIso).toLocaleString(numberLocale, {
          dateStyle: 'short',
          timeStyle: 'short',
        });
      } catch {
        return diagnosticReport.timestampIso;
      }
    })();

    const batText =
      env.batteryLevel !== null
        ? `${env.batteryLevel}% (${
            env.batteryCharging === true
              ? t('bench.diagEnvCharging')
              : env.batteryCharging === false
                ? t('bench.diagEnvDischarging')
                : 'N/A'
          })`
        : 'N/A';

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="benchmark-results-title"
        style={modalBackdropStyle}
        className={`animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/84 ${modalBackdropClass}`}
      >
        <div
          className="pointer-events-none flex h-full w-full items-center justify-center"
          style={modalWrapperStyle}
        >
        <div
          className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/40 bg-[#101B2D] shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E8B84B]/18 px-4 py-3 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2
                id="benchmark-results-title"
                className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] text-[#F4EFE6] truncate"
              >
                {t('bench.diagTitle')}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#F4EFE6]/60 font-mono tabular-nums">
                <span>v{diagnosticReport.appVersion}</span>
                <span aria-hidden="true">·</span>
                <span>{formattedDiagDate}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {qualityLabel(diagnosticReport.quality)} ({diagnosticReport.canvasWidth}×
                  {diagnosticReport.canvasHeight})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              aria-label={t('bench.close')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#F4EFE6]/70 transition-colors hover:bg-[#132035] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto touch-pan-y px-4 py-4 sm:px-6">
            {env.lowBatteryThrottleSuspected && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-[#E85D4A]/55 bg-[#2A141A] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#FFB4A9]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7B66]" aria-hidden="true" />
                <span>{t('bench.diagBatteryWarning')}</span>
              </div>
            )}

            <p className="text-xs text-[#F4EFE6]/75">{t('bench.diagHint')}</p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E8B84B]/25 text-[#F4EFE6]/65">
                    <th className="py-2 pr-3 font-medium">{t('bench.isolationColScene')}</th>
                    <th className="px-2 py-2 font-medium">{t('bench.avgFps')}</th>
                    <th className="px-2 py-2 font-medium">p95</th>
                    <th className="px-2 py-2 font-medium">{t('bench.worstFrame')}</th>
                    <th className="pl-2 py-2 font-medium text-right">Upd / Ren</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8B84B]/12 font-mono text-[11px] sm:text-xs">
                  {diagnosticReport.scenes.map((s) => (
                    <tr key={s.scene}>
                      <td className="py-2.5 pr-3 font-sans font-medium text-[#F4EFE6]">
                        {t(`bench.diag.${s.scene}`)}
                      </td>
                      <td className="px-2 py-2.5 font-semibold text-[#F6D379]">
                        {formatNum(s.avgFps, 1)}
                      </td>
                      <td className="px-2 py-2.5 text-[#F4EFE6]/85">
                        {formatNum(s.p95Ms, 1)} ms
                      </td>
                      <td className="px-2 py-2.5 text-[#F4EFE6]/90">
                        {formatNum(s.worstFrameMs, 1)} ms{' '}
                        <span className="text-[#F4EFE6]/55">
                          ({formatBenchmarkCause(s.worstFrameCause, lang)})
                        </span>
                      </td>
                      <td className="pl-2 py-2.5 text-right text-[#F4EFE6]/75">
                        {formatNum(s.avgUpdateMs, 2)} / {formatNum(s.avgRenderMs, 2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 border-t border-[#E8B84B]/18 pt-3 text-[11px] text-[#F4EFE6]/65">
              <div className="font-semibold text-[#F4EFE6]/85">{t('bench.deviceInfo')}</div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
                <span>{meta.userAgentSummary}</span>
                <span aria-hidden="true">·</span>
                <span>{meta.hardwareConcurrency ?? '?'} cores</span>
                <span aria-hidden="true">·</span>
                <span>
                  {meta.screenWidth}×{meta.screenHeight} (DPR {meta.devicePixelRatio})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono tabular-nums text-[#F4EFE6]/75">
                <span>
                  {t('bench.diagEnvBattery')}: {batText}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('bench.diagEnvVisibility')}: {env.visibilityState}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('bench.diagEnvSaveData')}: {env.saveData === null ? 'N/A' : String(env.saveData)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('bench.diagEnvReducedMotion')}: {String(env.reducedMotion)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E8B84B]/18 bg-[#0D1626] px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => void handleCopy()}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? t('bench.copied') : t('bench.copy')}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onStartDiagnostic}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/30 px-4 text-xs font-medium text-[#F4EFE6]/85 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('bench.retry')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={onHover}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#E8B84B] px-5 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
              >
                {t('bench.close')}
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Results View
  if (!report || report.results.length === 0) return null;

  const isMultiPass = report.results.length > 1;
  const primaryRes: BenchmarkPassResult = report.results[0];
  const overall = computeOverallReportScore(report.results);
  const firstMeta = primaryRes.meta;
  const formattedDate = (() => {
    try {
      return new Date(report.timestampIso).toLocaleString(numberLocale, {
        dateStyle: 'short',
        timeStyle: 'short',
      });
    } catch {
      return report.timestampIso;
    }
  })();

  const prevSameRuns = history.filter((r) => r.id !== report.id).slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="benchmark-results-title"
      style={modalBackdropStyle}
      className={`animate-modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#0B1320]/84 ${modalBackdropClass}`}
    >
      <div
        className="pointer-events-none flex h-full w-full items-center justify-center"
        style={modalWrapperStyle}
      >
      <div
        className="animate-modal-panel pointer-events-auto flex max-h-[94%] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/35 bg-[#101B2D] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E8B84B]/18 px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2
              id="benchmark-results-title"
              className="font-display text-base sm:text-lg font-semibold tracking-[0.12em] text-[#F4EFE6] truncate"
            >
              {t('bench.resultsTitle')}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#F4EFE6]/60 font-mono tabular-nums">
              <span>v{report.appVersion}</span>
              <span aria-hidden="true">·</span>
              <span>{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span>
                {firstMeta.fpsLimit === 0
                  ? t('settings.fpsAuto')
                  : `${firstMeta.fpsLimit} FPS cap`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onHover}
            aria-label={t('bench.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#F4EFE6]/70 transition-colors hover:bg-[#132035] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto touch-pan-y px-4 py-4 sm:px-6">
          {/* Top Score + Grade Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8B84B]/18 pb-4">
            <div className="flex items-baseline gap-4">
              <div>
                <div className="text-[11px] text-[#F4EFE6]/60">{t('bench.scoreLabel')}</div>
                <div className="font-mono text-3xl sm:text-4xl font-bold text-[#E8B84B] tabular-nums leading-none mt-1">
                  {isMultiPass ? overall.score : primaryRes.score}
                  <span className="text-sm font-normal text-[#F4EFE6]/50">/100</span>
                </div>
              </div>
              <div className="pl-3 border-l border-[#E8B84B]/20">
                <div className="text-[11px] text-[#F4EFE6]/60">
                  {isMultiPass ? t('bench.qualityAll') : qualityLabel(primaryRes.quality)}
                </div>
                <div
                  className={`font-display text-2xl sm:text-3xl font-bold leading-none mt-1 ${gradeTextColor(
                    isMultiPass ? overall.grade : primaryRes.grade
                  )}`}
                >
                  {t('bench.gradeLabel', {
                    grade: isMultiPass ? overall.grade : primaryRes.grade,
                  })}
                </div>
              </div>
            </div>

            {!isMultiPass && (
              <DeltaSummary
                delta={findPreviousPassDelta(history, primaryRes, report.id)}
                locale={numberLocale}
                vsPrevLabel={t('bench.deltaVsPrev')}
                worstUnitLabel={t('bench.deltaWorstUnit')}
              />
            )}
          </div>

          {isMultiPass ? (
            /* Side-by-side 3-quality comparison table */
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#F4EFE6]">{t('bench.compareTitle')}</div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E8B84B]/25 text-[#F4EFE6]/65">
                      <th className="py-2 pr-3 font-medium">{t('bench.metricCol')}</th>
                      {report.results.map((res) => (
                        <th key={res.quality} className="px-2 py-2 font-semibold text-[#E8B84B]">
                          {qualityLabel(res.quality)}
                          <span className="block font-mono text-[10px] font-normal text-[#F4EFE6]/50">
                            {res.meta.canvasWidth}×{res.meta.canvasHeight}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8B84B]/12 font-mono text-[11px] sm:text-xs">
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.scoreLabel')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 font-semibold text-[#F4EFE6]">
                          {res.score}/100{' '}
                          <span className={gradeTextColor(res.grade)}>({res.grade})</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.deltaVsPrev')}</td>
                      {report.results.map((res) => {
                        const d = findPreviousPassDelta(history, res, report.id);
                        return (
                          <td key={res.quality} className="px-2 py-2 text-[11px]">
                            {d ? (
                              <span
                                className={
                                  d.avgFpsDelta > 0.05
                                    ? 'text-[#4ADE80]'
                                    : d.avgFpsDelta < -0.05
                                      ? 'text-[#F87171]'
                                      : 'text-[#F4EFE6]/65'
                                }
                              >
                                {formatSigned(d.avgFpsDelta, 1, numberLocale)} FPS /{' '}
                                {formatSigned(d.worstFrameMsDelta, 1, numberLocale)} ms
                              </span>
                            ) : (
                              <span className="text-[#F4EFE6]/35">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.avgFps')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 font-semibold text-[#F4EFE6]">
                          {formatNum(res.avgFps, 1)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">
                        {t('bench.minFps')} / {t('bench.low1Fps')} / {t('bench.low01Fps')}
                      </td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.minFps, 1)} / {formatNum(res.low1Fps, 1)} /{' '}
                          {formatNum(res.low01Fps, 1)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.percentiles')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.p50Ms, 1)} / {formatNum(res.p95Ms, 1)} /{' '}
                          {formatNum(res.p99Ms, 1)} ms
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.worstFrame')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/90">
                          {formatNum(res.worstFrameMs, 1)} ms{' '}
                          <span className="text-[#F4EFE6]/50">({formatBenchmarkCause(res.worstFrameCause, lang)})</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.stutters')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {res.framesOver33ms} / {res.framesOver50ms} / {res.framesOver100ms}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.updateTime')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.avgUpdateMs, 2)} / {formatNum(res.p95UpdateMs, 2)} ms
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.renderTime')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.avgRenderMs, 2)} / {formatNum(res.p95RenderMs, 2)} ms
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.phaseCommonRange')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.phases.common.avgFps, 1)} FPS (max{' '}
                          {formatNum(res.phases.common.worstFrameMs, 1)} ms)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.phaseMiniBossRange')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.phases.miniboss.avgFps, 1)} FPS (max{' '}
                          {formatNum(res.phases.miniboss.worstFrameMs, 1)} ms)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.phaseBossRange')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[#F4EFE6]/85">
                          {formatNum(res.phases.boss.avgFps, 1)} FPS (max{' '}
                          {formatNum(res.phases.boss.worstFrameMs, 1)} ms)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.peakEntities')}</td>
                      {report.results.map((res) => (
                        <td key={res.quality} className="px-2 py-2 text-[11px] text-[#F4EFE6]/80">
                          {res.peakEntities.bullets}B / {res.peakEntities.enemies}E /{' '}
                          {res.peakEntities.particles}P / {res.peakEntities.sparks}S
                        </td>
                      ))}
                    </tr>
                    {report.results.some((res) => res.shipsTested && res.shipsTested.length > 0) && (
                      <tr>
                        <td className="py-2 pr-3 font-sans text-[#F4EFE6]/75">{t('bench.shipsTested')}</td>
                        {report.results.map((res) => (
                          <td key={res.quality} className="px-2 py-2 font-sans text-[11px] text-[#F4EFE6]/80">
                            {res.shipsTested
                              ? res.shipsTested.map((s) => BENCHMARK_SHIP_DISPLAY_NAMES[s]).join(', ')
                              : '—'}
                          </td>
                        ))}
                      </tr>
                    )}
                    {report.results.some((res) => res.bossBreakdown) &&
                      BENCHMARK_BOSS_LIST.filter((kind) =>
                        report.results.some((res) => res.bossBreakdown?.[kind])
                      ).map((kind) => (
                        <tr key={kind}>
                          <td className="py-1.5 pr-3 font-sans text-[#F4EFE6]/70">
                            {BENCHMARK_BOSS_DISPLAY_NAMES[kind][lang === 'pt' ? 'pt' : 'en']}
                          </td>
                          {report.results.map((res) => {
                            const entry = res.bossBreakdown?.[kind];
                            return (
                              <td key={res.quality} className="px-2 py-1.5 text-[11px] text-[#F4EFE6]/80">
                                {entry
                                  ? `${formatNum(entry.avgFps, 1)} FPS (${formatNum(entry.worstFrameMs, 1)} ms)`
                                  : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Single Quality Detailed View */
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border-b border-[#E8B84B]/12 pb-2">
                  <div className="text-[11px] text-[#F4EFE6]/55">{t('bench.avgFps')}</div>
                  <div className="font-mono text-xl font-semibold text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.avgFps, 1)}
                  </div>
                </div>
                <div className="border-b border-[#E8B84B]/12 pb-2">
                  <div className="text-[11px] text-[#F4EFE6]/55">{t('bench.low1Fps')}</div>
                  <div className="font-mono text-xl font-semibold text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.low1Fps, 1)}
                  </div>
                </div>
                <div className="border-b border-[#E8B84B]/12 pb-2">
                  <div className="text-[11px] text-[#F4EFE6]/55">{t('bench.low01Fps')}</div>
                  <div className="font-mono text-xl font-semibold text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.low01Fps, 1)}
                  </div>
                </div>
                <div className="border-b border-[#E8B84B]/12 pb-2">
                  <div className="text-[11px] text-[#F4EFE6]/55">{t('bench.minFps')}</div>
                  <div className="font-mono text-xl font-semibold text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.minFps, 1)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.percentiles')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.p50Ms, 1)} / {formatNum(primaryRes.p95Ms, 1)} /{' '}
                    {formatNum(primaryRes.p99Ms, 1)} ms
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.worstFrame')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.worstFrameMs, 1)} ms{' '}
                    <span className="text-[#F4EFE6]/55">
                      ({formatBenchmarkCause(primaryRes.worstFrameCause, lang)})
                    </span>
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.stutters')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {primaryRes.framesOver33ms} / {primaryRes.framesOver50ms} /{' '}
                    {primaryRes.framesOver100ms}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.updateTime')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.avgUpdateMs, 2)} / {formatNum(primaryRes.p95UpdateMs, 2)} ms
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.renderTime')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {formatNum(primaryRes.avgRenderMs, 2)} / {formatNum(primaryRes.p95RenderMs, 2)} ms
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E8B84B]/10 py-1.5">
                  <span className="text-[#F4EFE6]/65">{t('bench.peakEntities')}</span>
                  <span className="font-mono text-[#F4EFE6] tabular-nums">
                    {t('bench.entitiesSummary', {
                      bullets: primaryRes.peakEntities.bullets,
                      enemies: primaryRes.peakEntities.enemies,
                      particles: primaryRes.peakEntities.particles,
                      sparks: primaryRes.peakEntities.sparks,
                    })}
                  </span>
                </div>
              </div>

              {/* Per-Phase Breakdown Table */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[#F4EFE6]">
                  {t('bench.phasesTitle')}
                </div>
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E8B84B]/20 text-[#F4EFE6]/60">
                      <th className="py-1.5 pr-3 font-medium">{t('bench.phaseCol')}</th>
                      <th className="px-2 py-1.5 font-medium">{t('bench.avgFps')}</th>
                      <th className="pl-2 py-1.5 font-medium text-right">{t('bench.worstFrame')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8B84B]/10 font-mono">
                    <tr>
                      <td className="py-1.5 pr-3 font-sans text-[#F4EFE6]/85">
                        {t('bench.phaseCommonRange')}
                      </td>
                      <td className="px-2 py-1.5 text-[#F4EFE6]">
                        {formatNum(primaryRes.phases.common.avgFps, 1)} FPS
                      </td>
                      <td className="pl-2 py-1.5 text-right text-[#F4EFE6]/85">
                        {formatNum(primaryRes.phases.common.worstFrameMs, 1)} ms
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-3 font-sans text-[#F4EFE6]/85">
                        {t('bench.phaseMiniBossRange')}
                      </td>
                      <td className="px-2 py-1.5 text-[#F4EFE6]">
                        {formatNum(primaryRes.phases.miniboss.avgFps, 1)} FPS
                      </td>
                      <td className="pl-2 py-1.5 text-right text-[#F4EFE6]/85">
                        {formatNum(primaryRes.phases.miniboss.worstFrameMs, 1)} ms
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-3 font-sans text-[#F4EFE6]/85">
                        {t('bench.phaseBossRange')}
                      </td>
                      <td className="px-2 py-1.5 text-[#F4EFE6]">
                        {formatNum(primaryRes.phases.boss.avgFps, 1)} FPS
                      </td>
                      <td className="pl-2 py-1.5 text-right text-[#F4EFE6]/85">
                        {formatNum(primaryRes.phases.boss.worstFrameMs, 1)} ms
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {primaryRes.shipsTested && primaryRes.shipsTested.length > 0 && (
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E8B84B]/12 pt-2 text-xs">
                  <span className="text-[#F4EFE6]/65">{t('bench.shipsTested')}</span>
                  <span className="font-mono text-[#7AE4FF]/90">
                    {primaryRes.shipsTested.map((s) => BENCHMARK_SHIP_DISPLAY_NAMES[s]).join(' · ')}
                  </span>
                </div>
              )}

              {primaryRes.bossBreakdown && (
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-[#F4EFE6]">
                    {t('bench.bossBreakdownTitle')}
                  </div>
                  <table className="w-full border-collapse text-left text-xs tabular-nums">
                    <tbody className="divide-y divide-[#E8B84B]/10 font-mono">
                      {BENCHMARK_BOSS_LIST.map((kind) => {
                        const entry = primaryRes.bossBreakdown?.[kind];
                        if (!entry) return null;
                        return (
                          <tr key={kind}>
                            <td className="py-1.5 pr-3 font-sans text-[#F4EFE6]/85">
                              {BENCHMARK_BOSS_DISPLAY_NAMES[kind][lang === 'pt' ? 'pt' : 'en']}
                            </td>
                            <td className="px-2 py-1.5 text-[#F4EFE6]">
                              {formatNum(entry.avgFps, 1)} FPS
                            </td>
                            <td className="pl-2 py-1.5 text-right text-[#F4EFE6]/85">
                              {formatNum(entry.worstFrameMs, 1)} ms
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Device Info + Heap + Repeat Guidance */}
          <div className="space-y-1.5 border-t border-[#E8B84B]/18 pt-3 text-[11px] text-[#F4EFE6]/65">
            <div className="font-semibold text-[#F4EFE6]/85">{t('bench.deviceInfo')}</div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
              <span>{firstMeta.userAgentSummary}</span>
              <span aria-hidden="true">·</span>
              <span>{firstMeta.hardwareConcurrency ?? '?'} cores</span>
              {firstMeta.deviceMemoryGb !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{firstMeta.deviceMemoryGb} GB RAM</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {firstMeta.screenWidth}×{firstMeta.screenHeight} (DPR {firstMeta.devicePixelRatio})
              </span>
              {!isMultiPass && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Canvas {firstMeta.canvasWidth}×{firstMeta.canvasHeight}
                  </span>
                </>
              )}
            </div>
            {primaryRes.heapStartMb !== null && primaryRes.heapEndMb !== null && (
              <div className="font-mono tabular-nums">
                <span className="font-sans text-[#F4EFE6]/55">{t('bench.heapLabel')}: </span>
                <span>
                  {formatNum(primaryRes.heapStartMb, 1)} MB → {formatNum(primaryRes.heapEndMb, 1)} MB
                </span>
              </div>
            )}
            {prevSameRuns.length > 0 && (
              <div className="pt-1 text-[#F4EFE6]/55">
                {t('bench.historyTitle', { count: history.length })}:{' '}
                {prevSameRuns
                  .map((r) => {
                    const s = computeOverallReportScore(r.results);
                    return `v${r.appVersion} (${s.score}/100 ${s.grade})`;
                  })
                  .join(' · ')}
              </div>
            )}
            <p className="pt-1 text-[#F4EFE6]/60 leading-relaxed">{t('bench.repeatTip')}</p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E8B84B]/18 bg-[#0D1626] px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => void handleCopy()}
            onMouseEnter={onHover}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/40 bg-[#132035] px-4 text-xs font-semibold text-[#E8B84B] transition-colors hover:border-[#E8B84B] hover:bg-[#182942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copied ? t('bench.copied') : t('bench.copy')}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E8B84B]/30 px-4 text-xs font-medium text-[#F4EFE6]/85 transition-colors hover:border-[#E8B84B] hover:text-[#E8B84B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84B] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('bench.retry')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onHover}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#E8B84B] px-5 text-xs font-semibold text-[#0B1320] transition-colors hover:bg-[#F3C966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] whitespace-nowrap cursor-pointer"
            >
              {t('bench.close')}
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
