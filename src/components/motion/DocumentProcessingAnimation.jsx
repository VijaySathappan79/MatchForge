import React, { useEffect, useState } from 'react';
import { Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { MatchForgeLogo } from '../BrandLogos';
import { useMotion } from './MotionProvider';

const EVAL_STAGES = [
  'Reading document structure & metadata',
  'Evaluating seven weighted dimensions',
  'Cross-checking skill & impact evidence',
  'Ranking recommended role alignment',
  'Preparing interactive evaluation',
];

/**
 * Refined Swiss document processing card.
 * - `mode="extracting"`: displays REAL OCR extraction progress (never fake).
 * - `mode="analyzing"`: displays evaluation stages while awaiting ATSEval response.
 * - `mode="complete"`: brief subtle completion indicator before card reveal.
 */
export default function DocumentProcessingAnimation({
  mode = 'analyzing',
  fileName = '',
  category = 'pdf',
  progress = 0,
}) {
  const { effectiveReduced } = useMotion();
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (mode !== 'analyzing') return undefined;
    setStageIdx(0);
    const id = setInterval(() => {
      setStageIdx((prev) => Math.min(EVAL_STAGES.length - 1, prev + 1));
    }, 1800);
    return () => clearInterval(id);
  }, [mode]);

  if (mode === 'complete') {
    return (
      <div className="sw-surface mf-page-enter flex items-center gap-3 border-l-[3px] border-l-swiss-green px-5 py-3.5">
        <CheckCircle2 className="h-4 w-4 text-swiss-green" />
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-swiss-graphite dark:text-swiss-darkInk">
          Document Ready · {fileName || 'Verified'}
        </span>
      </div>
    );
  }

  if (mode === 'extracting') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    return (
      <div
        className="sw-surface mf-page-enter relative overflow-hidden border-l-[3px] border-l-swiss-red p-5 sm:p-6"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
          <div className="flex min-w-0 items-center gap-3">
            <MatchForgeLogo size={26} className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-red" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-red">
                  {pct < 25 ? 'Reading Document' : pct < 85 ? 'Extracting Text Layers' : 'Finalizing OCR'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                {fileName || 'Uploaded Document'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="border border-swiss-grid bg-swiss-tint px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkTint dark:text-swiss-darkInk">
              {category}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
              {pct}%
            </span>
          </div>
        </div>

        {/* Real GPU Progress Meter */}
        <div className="mt-4 h-[2px] w-full overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid">
          <div
            className="h-full w-full origin-left bg-swiss-red"
            style={{
              transform: `scaleX(${Math.max(0.02, pct / 100)})`,
              transition: effectiveReduced ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>

        {/* Animated Swiss Document Sheet Preview */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12">
          <div className="relative overflow-hidden border border-swiss-grid bg-swiss-tint p-4 dark:border-swiss-darkGrid dark:bg-swiss-darkTint sm:col-span-4">
            <div className="flex items-center justify-between text-swiss-grey/70">
              <FileText className="h-4 w-4" />
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em]">Scan Sheet</span>
            </div>
            <div className="mt-3 space-y-2">
              <div className="h-2.5 w-3/4 bg-swiss-grid dark:bg-swiss-darkGrid" />
              <div className="h-2 w-1/2 bg-swiss-grid/80 dark:bg-swiss-darkGrid/80" />
              <div className="mt-3 h-1.5 w-full bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-11/12 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-5/6 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-4/5 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
            </div>
            {!effectiveReduced && (
              <div
                aria-hidden="true"
                className="mf-scan-beam pointer-events-none absolute inset-x-0 h-[2px] bg-swiss-red/80"
              />
            )}
          </div>

          <div className="flex flex-col justify-center space-y-3 sm:col-span-8">
            <p className="sw-label">Active Extraction Progress</p>
            <div className="space-y-2">
              <div className="mf-shimmer h-2.5 w-full" />
              <div className="mf-shimmer h-2.5 w-11/12" style={{ animationDelay: '120ms' }} />
              <div className="mf-shimmer h-2.5 w-4/5" style={{ animationDelay: '220ms' }} />
              <div className="mf-shimmer h-2.5 w-2/3" style={{ animationDelay: '320ms' }} />
            </div>
            <p className="font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
              Coordinate-aware layout parsing keeps columns, headers, and bullet boundaries intact.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* mode === 'analyzing' */
  return (
    <div
      className="sw-surface mf-page-enter p-5 sm:p-8"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
        <div className="flex items-center gap-3">
          <MatchForgeLogo size={26} className="shrink-0" />
          <div className="flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-red" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-graphite dark:text-swiss-darkInk">
              {EVAL_STAGES[stageIdx]}
            </span>
          </div>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-swiss-grey dark:text-swiss-darkGrey">
          Evaluating
        </span>
      </div>

      {/* Indeterminate hairline activity sweep (no fake %!) */}
      <div className="relative mb-7 h-[2px] w-full overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid">
        <div className="mf-splash-sweep absolute inset-y-0 w-1/3 bg-swiss-red" />
      </div>

      {/* Swiss Evaluation Skeleton */}
      <div className="grid grid-cols-1 gap-8 border-b border-swiss-grid pb-7 dark:border-swiss-darkGrid md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="mf-shimmer h-2.5 w-28" />
          <div className="mf-shimmer mt-3 h-16 w-40" />
          <div className="mf-shimmer mt-4 h-2 w-full max-w-sm" />
        </div>
        <div className="space-y-4 md:col-span-4 md:border-l md:border-swiss-grid md:pl-6 dark:md:border-swiss-darkGrid">
          <div className="mf-shimmer h-2.5 w-24" />
          <div className="mf-shimmer h-9 w-28" />
          <div className="mf-shimmer h-4 w-44" />
        </div>
        <div className="grid grid-cols-3 gap-2 md:col-span-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <div className="mf-shimmer h-6 w-8" />
              <div className="mf-shimmer mt-2 h-2 w-12" />
            </div>
          ))}
        </div>
      </div>

      {/* Seven-Axis Skeleton Rows */}
      <div className="mt-7 space-y-3">
        <div className="mf-shimmer h-3 w-48" />
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 items-center gap-3 border-b border-swiss-grid py-2.5 dark:border-swiss-darkGrid"
          >
            <div className="mf-shimmer col-span-4 h-2.5" style={{ animationDelay: `${idx * 60}ms` }} />
            <div className="mf-shimmer col-span-6 h-1.5" style={{ animationDelay: `${idx * 60 + 40}ms` }} />
            <div className="mf-shimmer col-span-2 ml-auto h-3 w-10" style={{ animationDelay: `${idx * 60 + 80}ms` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
