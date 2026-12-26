import React, { useState, useEffect } from 'react';
import { Loader2, FileText } from 'lucide-react';
import { MatchForgeLogo } from './BrandLogos';

const ANALYSIS_STEPS = [
  'Parsing resume structure & contact metadata',
  'Scoring seven evaluation axes',
  'Corroborating skills & impact evidence',
  'Ranking recommended career roles',
  'Compiling full diagnostic report',
];

export default function PreviewLoader({
  mode = 'analyzing',
  fileName = '',
  category = 'pdf',
  progress = 0,
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (mode !== 'analyzing') return;
    setStepIdx(0);
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % ANALYSIS_STEPS.length);
    }, 1700);
    return () => clearInterval(id);
  }, [mode]);

  if (mode === 'extracting') {
    const pct = Math.max(4, Math.min(100, Number(progress) || 0));
    return (
      <div className="sw-surface animate-swiss-enter relative overflow-hidden border-l-[3px] border-l-swiss-red p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
          <div className="flex min-w-0 items-center gap-3">
            <MatchForgeLogo size={26} className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-red" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-red">
                  Scanning Document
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

        {/* Live Progress Track */}
        <div className="mt-4 h-[3px] w-full bg-swiss-grid dark:bg-swiss-darkGrid">
          <div
            className="h-full bg-swiss-red transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Document Preview Wireframe Skeleton */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12">
          <div className="relative overflow-hidden border border-swiss-grid bg-swiss-tint p-4 dark:border-swiss-darkGrid dark:bg-swiss-darkTint sm:col-span-4">
            <div className="flex items-center justify-between text-swiss-grey/70">
              <FileText className="h-4 w-4" />
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em]">OCR Preview</span>
            </div>
            <div className="mt-3 space-y-2 animate-pulse">
              <div className="h-2.5 w-3/4 bg-swiss-grid dark:bg-swiss-darkGrid" />
              <div className="h-2 w-1/2 bg-swiss-grid/80 dark:bg-swiss-darkGrid/80" />
              <div className="mt-3 h-1.5 w-full bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-11/12 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-5/6 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-1.5 w-4/5 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
            </div>
            {/* Moving scan line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 h-[2px] bg-swiss-red/70 transition-all duration-200"
              style={{ top: `${Math.min(92, Math.max(8, pct))}%` }}
            />
          </div>

          <div className="flex flex-col justify-center space-y-3 sm:col-span-8">
            <p className="sw-label">Extracting Readable Text Layers</p>
            <div className="space-y-2 animate-pulse">
              <div className="h-2.5 w-full bg-swiss-grid dark:bg-swiss-darkGrid" />
              <div className="h-2.5 w-11/12 bg-swiss-grid/85 dark:bg-swiss-darkGrid/85" />
              <div className="h-2.5 w-4/5 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
              <div className="h-2.5 w-2/3 bg-swiss-grid/60 dark:bg-swiss-darkGrid/60" />
            </div>
            <p className="font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
              Preparing text for ATSEval analysis & interactive resume overview…
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* mode === 'analyzing' — Full MatchCard Preview Skeleton */
  return (
    <div className="sw-surface animate-swiss-enter p-5 sm:p-8" aria-live="polite" aria-busy="true">
      {/* Top Status Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
        <div className="flex items-center gap-3">
          <MatchForgeLogo size={26} className="shrink-0" />
          <div className="flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-red" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-graphite dark:text-swiss-darkInk">
              {ANALYSIS_STEPS[stepIdx]}
            </span>
          </div>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-swiss-grey dark:text-swiss-darkGrey">
          Step 0{stepIdx + 1} / 0{ANALYSIS_STEPS.length}
        </span>
      </div>

      {/* Animated Indeterminate Progress Line */}
      <div className="mb-7 h-[2px] w-full overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid">
        <div
          className="h-full bg-swiss-red transition-all duration-700"
          style={{ width: `${Math.round(((stepIdx + 1) / ANALYSIS_STEPS.length) * 90)}%` }}
        />
      </div>

      {/* Skeleton Score Header */}
      <div className="grid grid-cols-1 gap-8 border-b border-swiss-grid pb-7 animate-pulse dark:border-swiss-darkGrid md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="h-2.5 w-28 bg-swiss-grid dark:bg-swiss-darkGrid" />
          <div className="mt-3 h-16 w-40 bg-swiss-grid dark:bg-swiss-darkGrid" />
          <div className="mt-4 h-2 w-full max-w-sm bg-swiss-grid/80 dark:bg-swiss-darkGrid/80" />
        </div>
        <div className="space-y-4 md:col-span-4 md:border-l md:border-swiss-grid md:pl-6 dark:md:border-swiss-darkGrid">
          <div className="h-2.5 w-24 bg-swiss-grid dark:bg-swiss-darkGrid" />
          <div className="h-9 w-28 bg-swiss-grid dark:bg-swiss-darkGrid" />
          <div className="h-4 w-44 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
        </div>
        <div className="grid grid-cols-3 gap-2 md:col-span-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <div className="h-6 w-8 bg-swiss-grid dark:bg-swiss-darkGrid" />
              <div className="mt-2 h-2 w-12 bg-swiss-grid/70 dark:bg-swiss-darkGrid/70" />
            </div>
          ))}
        </div>
      </div>

      {/* Skeleton Seven-Axis Ledger */}
      <div className="mt-7 space-y-3 animate-pulse">
        <div className="h-3 w-48 bg-swiss-grid dark:bg-swiss-darkGrid" />
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 items-center gap-3 border-b border-swiss-grid py-2.5 dark:border-swiss-darkGrid"
          >
            <div className="col-span-4 h-2.5 bg-swiss-grid dark:bg-swiss-darkGrid" />
            <div className="col-span-6 h-2 bg-swiss-grid/75 dark:bg-swiss-darkGrid/75" />
            <div className="col-span-2 ml-auto h-3 w-10 bg-swiss-grid dark:bg-swiss-darkGrid" />
          </div>
        ))}
      </div>

      {/* Skeleton Recommended Roles */}
      <div className="mt-7 grid grid-cols-1 gap-3 animate-pulse md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="border border-swiss-grid p-4 dark:border-swiss-darkGrid">
            <div className="h-2.5 w-16 bg-swiss-grid dark:bg-swiss-darkGrid" />
            <div className="mt-2.5 h-4 w-3/4 bg-swiss-grid dark:bg-swiss-darkGrid" />
            <div className="mt-3 h-2 w-full bg-swiss-grid/75 dark:bg-swiss-darkGrid/75" />
            <div className="mt-3 h-2 w-2/3 bg-swiss-grid/60 dark:bg-swiss-darkGrid/60" />
          </div>
        ))}
      </div>
    </div>
  );
}
