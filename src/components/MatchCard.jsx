import React, { useState, useRef, useMemo } from 'react';
import { Download, Printer, Copy, RotateCcw, Target, ShieldCheck } from 'lucide-react';
import { copyToClipboard, downloadJson, getScoreTone } from '../lib/utils';
import ApiAnalyticsDashboard from './ApiAnalyticsDashboard';
import AiProviderBar from './AiProviderBar';
import ResumeOverview from './ResumeOverview';
import AtsVerifierPanel from './AtsVerifierPanel';

class AnalyticsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Render error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="sw-tint mt-4 space-y-2 p-4 text-xs">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-red">
            Analytics Render Fallback
          </p>
          <p className="text-swiss-grey dark:text-swiss-darkGrey">{this.state.message}</p>
          <pre className="max-h-72 overflow-auto font-mono text-[10px]">
            {JSON.stringify(this.props.raw, null, 2)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function MatchCard({
  cardKey,
  result,
  fileName,
  extractedText,
  jdText = '',
  onRerun,
  onAttachForJd,
  onNotify,
}) {
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'overview' | 'analytics' | 'ocr' | 'verifier'
  const analyticsRef = useRef(null);

  // Derive real per-axis projected gains directly from projected_score_breakdown (never fabricated)
  const projectedGainByAxis = useMemo(() => {
    const map = {};
    const gains =
      result?.suggestionGains ||
      result?.raw?.projected_score_breakdown?.per_suggestion_gains ||
      [];
    if (!Array.isArray(gains)) return map;
    for (const g of gains) {
      if (g && g.category && typeof g.estimated_gain === 'number') {
        map[g.category] = (map[g.category] || 0) + g.estimated_gain;
      }
    }
    return map;
  }, [result]);

  const openAnalytics = () => {
    setActiveTab('analytics');
    setTimeout(() => {
      analyticsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  if (!result) return null;

  const tone = getScoreTone(result.overallScore);
  const matched = result.matched || [];
  const partial = result.partial || [];
  const missing = result.missing || [];
  const recommendedRoles = Array.isArray(result.recommendedRoles)
    ? result.recommendedRoles
    : Array.isArray(result.raw?.recommended_roles)
      ? result.raw.recommended_roles
      : [];
  const roleNote =
    result.roleAlignmentEvidence ||
    result.raw?.score_ledger?.role_alignment?.evidence_used?.[0] ||
    null;
  const ledgerMap = result.raw?.score_ledger || result.scoreLedger || {};

  const scoreNum = typeof result.overallScore === 'number' ? result.overallScore : null;
  const projNum = typeof result.projectedScore === 'number' ? result.projectedScore : null;
  const scoreDisplay = scoreNum !== null ? scoreNum.toFixed(1) : '—';
  const projDisplay = projNum !== null ? projNum.toFixed(1) : null;
  const delta =
    scoreNum !== null && projNum !== null
      ? Math.max(0, Math.round((projNum - scoreNum) * 10) / 10)
      : null;

  const handleCopySummary = async () => {
    const lines = [
      `MatchForge Evaluation — ${fileName || 'Document'}`,
      `Mode: ${result.mode}`,
      `Overall Score: ${scoreNum !== null ? `${scoreDisplay}/100` : 'N/A'}`,
      projNum !== null ? `Projected Score: ${projDisplay}/100 (+${delta ?? 0})` : '',
      result.inferredRole ? `Profile: ${result.inferredRole}` : '',
      recommendedRoles.length
        ? `Recommended Roles: ${recommendedRoles.map((r) => `${r.role} (${Math.round(r.fit_score)}%)`).join(', ')}`
        : '',
      matched.length ? `Matched: ${matched.join(', ')}` : '',
      missing.length ? `Missing: ${missing.join(', ')}` : '',
    ].filter(Boolean);
    const ok = await copyToClipboard(lines.join('\n'));
    onNotify?.({
      type: ok ? 'success' : 'error',
      message: ok ? 'Summary copied to clipboard.' : 'Copy failed.',
    });
  };

  const handleExportJson = () => {
    downloadJson(
      {
        fileName: fileName || 'Document',
        generatedAt: new Date().toISOString(),
        source: result.source,
        requestId: result.requestId || null,
        result: result.raw || result,
      },
      `matchforge-${Date.now()}.json`
    );
    onNotify?.({ type: 'success', message: 'Report exported as JSON.' });
  };

  return (
    <article className="space-y-3">
      {result.fallbackUsed && (
        <div className="sw-tint border-l-[3px] border-l-swiss-amber px-4 py-2.5 text-xs text-swiss-graphite dark:text-swiss-darkInk">
          <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-amber">
            Fallback
          </span>
          Backend API unreachable — displaying deterministic local evaluation.{' '}
          {result.fallbackReason ? `(${result.fallbackReason})` : ''}
        </div>
      )}

      <div className="sw-surface p-5 sm:p-8">
        {/* Top Swiss Navigation Bar */}
        <div className="no-print mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid dark:border-swiss-darkGrid">
          <div role="tablist" aria-label="Evaluation views" className="flex flex-wrap items-center gap-6">
            {[
              { id: 'summary', num: '01', label: 'Summary' },
              { id: 'overview', num: '02', label: 'Resume Overview' },
              { id: 'analytics', num: '03', label: 'Full API Analytics' },
              { id: 'ocr', num: '04', label: 'OCR Text' },
              { id: 'verifier', num: '05', label: 'AI Verifier' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => (tab.id === 'analytics' ? openAnalytics() : setActiveTab(tab.id))}
                  className={`relative pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${active
                    ? 'text-swiss-graphite dark:text-swiss-darkInk'
                    : 'text-swiss-grey hover:text-swiss-graphite dark:text-swiss-darkGrey dark:hover:text-white'
                    }`}
                >
                  <span className={`mr-1.5 font-mono text-[10px] ${active ? 'text-swiss-red' : 'opacity-55'}`}>
                    {tab.num}
                  </span>
                  {tab.label}
                  <span
                    className={`absolute bottom-[-1px] left-0 right-0 h-[2px] bg-swiss-red transition-opacity duration-150 ${active ? 'opacity-100' : 'opacity-0'
                      }`}
                  />
                </button>
              );
            })}
          </div>

          <button type="button" onClick={handleExportJson} className="sw-btn mb-2">
            <Download className="h-3 w-3" />
            Export JSON
          </button>
        </div>

        {/* Editorial 12-Column Score Header: Actual vs Projected */}
        <header className="grid grid-cols-1 gap-8 border-b border-swiss-grid pb-7 dark:border-swiss-darkGrid md:grid-cols-12 md:items-end">
          {/* Dominant Actual Score */}
          <div className="md:col-span-5">
            <div className="mb-2 flex items-center gap-2">
              <span className="inline-block h-2 w-2 bg-swiss-red" aria-hidden="true" />
              <span className="sw-label">
                {result.mode === 'job_description' ? 'JD Alignment Score' : 'Overall ATS Score'}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-6xl font-bold leading-none tracking-[-0.04em] tabular-nums text-swiss-graphite dark:text-swiss-darkInk sm:text-[72px]">
                {scoreDisplay}
              </span>
              <span className="font-mono text-base font-medium text-swiss-grey dark:text-swiss-darkGrey">
                / 100
              </span>
            </div>

            {/* Dual Actual + Projected linear comparison gauge with ruler */}
            <div className="mt-4 max-w-sm">
              <div className="sw-bar-track sw-bar-track-ticks h-2">
                {projNum !== null && (
                  <div
                    className="absolute inset-y-0 left-0 bg-swiss-green/25 transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, projNum))}%` }}
                  />
                )}
                <div
                  className={`sw-bar-fill relative z-10 ${tone.bar}`}
                  style={{ width: `${scoreNum !== null ? Math.min(100, Math.max(0, scoreNum)) : 0}%` }}
                />
                {projNum !== null && (
                  <div
                    className="absolute inset-y-0 z-20 w-[2px] bg-swiss-graphite dark:bg-swiss-darkInk"
                    style={{ left: `min(calc(${Math.max(0, projNum)}% - 1px), calc(100% - 2px))` }}
                    title={`Projected: ${projDisplay}%`}
                  />
                )}
              </div>
              <div className="sw-ruler">
                <span>0</span>
                <span>25</span>
                <span>50</span>
                <span>75</span>
                <span>100</span>
              </div>
            </div>
          </div>

          {/* Distinct Projected Score & Delta + Profile */}
          <div className="space-y-4 md:col-span-4 md:border-l md:border-swiss-grid md:pl-6 dark:md:border-swiss-darkGrid">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="sw-label">Projected Score</span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-bold leading-none tabular-nums text-swiss-green dark:text-[#4DD09C]">
                    {projDisplay !== null ? projDisplay : '—'}
                  </span>
                  {delta !== null && delta > 0 && (
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-swiss-cobalt">
                      +{delta.toFixed(1)} PTS
                    </span>
                  )}
                </div>
              </div>
              <span className={`px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] ${tone.badge}`}>
                {result.mode === 'rejected' ? 'REJECTED' : tone.label}
              </span>
            </div>

            <div className="border-t border-swiss-grid pt-3 dark:border-swiss-darkGrid">
              <span className="sw-label">Inferred Profile</span>
              <h3 className="mt-0.5 text-lg font-bold leading-snug tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
                {result.inferredRole || 'Evaluation Complete'}
              </h3>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey">
                {result.mode === 'job_description' ? 'JD Mode' : 'Resume Only'}
                {result.estimatedYears != null ? ` · ${result.estimatedYears}y Exp` : ''}
                {result.processTimeMs ? ` · ${result.processTimeMs}ms` : ''}
              </p>
            </div>
          </div>

          {/* Compact Precision KPI Strip */}
          <div className="grid grid-cols-3 border-l border-t border-swiss-grid dark:border-swiss-darkGrid md:col-span-3">
            {(result.mode === 'job_description'
              ? [
                { label: 'Hit', val: matched.length, cls: 'text-swiss-green dark:text-[#4DD09C]' },
                { label: 'Part', val: partial.length, cls: 'text-[#A86B0A] dark:text-[#F0AF3A]' },
                { label: 'Miss', val: missing.length, cls: 'text-swiss-red dark:text-[#F26B68]' },
              ]
              : [
                { label: 'Skills', val: result.weightedKeywords?.length ?? 0, cls: 'text-swiss-cobalt' },
                { label: 'Sect', val: result.detectedSections?.length ?? 0, cls: 'text-swiss-green dark:text-[#4DD09C]' },
                { label: 'Sig', val: result.resumeSignals != null ? `${result.resumeSignals}/4` : '—', cls: 'text-swiss-graphite dark:text-swiss-darkInk' },
              ]
            ).map((cell) => (
              <div
                key={cell.label}
                className="flex flex-col justify-between border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid"
              >
                <span className="sw-label">{cell.label}</span>
                <span className={`mt-2 font-mono text-2xl font-bold leading-none tabular-nums ${cell.cls}`}>
                  {cell.val}
                </span>
              </div>
            ))}
          </div>
        </header>

        {/* Tab 02: Clickable Reviewable Resume Overview */}
        {activeTab === 'overview' && (
          <ResumeOverview
            key={`ov-${cardKey || fileName || 'doc'}`}
            fileName={fileName}
            extractedText={extractedText}
            result={result}
            onJumpToAnalytics={openAnalytics}
            onJumpToOcr={() => setActiveTab('ocr')}
            onNotify={onNotify}
          />
        )}

        {/* Tab 03: Full API Analytics */}
        {activeTab === 'analytics' && (
          <div ref={analyticsRef}>
            <AnalyticsErrorBoundary raw={result.raw || result}>
              <ApiAnalyticsDashboard data={result.raw || result} normalized={result} />
            </AnalyticsErrorBoundary>
          </div>
        )}

        {/* Tab 04: Editorial OCR Text Preview */}
        {activeTab === 'ocr' && (
          <section className="mt-7">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="sw-eyebrow">
                <span className="sw-index">04</span>
                <h4 className="sw-section-title">Extracted Document Transcript</h4>
              </div>
              <div className="flex items-center gap-3">
                <span className="sw-label">{fileName}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyToClipboard(extractedText || '');
                    onNotify?.({
                      type: ok ? 'success' : 'error',
                      message: ok ? 'Transcript copied.' : 'Copy failed.',
                    });
                  }}
                  className="sw-btn h-7 px-2.5 text-[9px]"
                >
                  <Copy className="h-3 w-3" />
                  Copy Text
                </button>
              </div>
            </div>
            <div className="border-t-2 border-swiss-graphite bg-swiss-tint p-5 dark:border-swiss-darkInk dark:bg-swiss-darkTint">
              <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-[1.7] text-swiss-graphite dark:text-swiss-darkInk">
                {extractedText || 'No extracted text available.'}
              </pre>
            </div>
          </section>
        )}

        {/* Tab 05: Independent AI ATS Verifier */}
        {activeTab === 'verifier' && (
          <AtsVerifierPanel
            key={`vf-${cardKey || fileName || 'doc'}`}
            resumeText={extractedText}
            result={result}
            jdText={jdText}
            onNotify={onNotify}
          />
        )}

        {/* Tab 01: Summary */}
        {activeTab === 'summary' && (
          <>
            {/* Section 01: Seven-Axis Analytical Ledger (Visual Centerpiece) */}
            <section className="mt-8">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="sw-eyebrow">
                  <span className="sw-index">01</span>
                  <h4 className="sw-section-title">Seven-Axis Evaluation Ledger</h4>
                </div>
                <div className="flex items-center gap-4 font-mono text-[9px] uppercase tracking-[0.12em] text-swiss-grey dark:text-swiss-darkGrey">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 bg-swiss-graphite dark:bg-swiss-darkInk" />
                    Actual
                  </span>
                  {Object.keys(projectedGainByAxis).length > 0 && (
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-2 w-[2px] bg-swiss-red" />
                      Gain Potential
                    </span>
                  )}
                </div>
              </div>

              {/* Column Header Row */}
              <div className="hidden border-b border-swiss-graphite pb-2 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-swiss-grey dark:border-swiss-darkInk dark:text-swiss-darkGrey md:grid md:grid-cols-12 md:gap-4">
                <span className="col-span-4">Dimension</span>
                <span className="col-span-1 text-right">Wt</span>
                <span className="col-span-4">Measurement (0–100)</span>
                <span className="col-span-1 text-right">Pts</span>
                <span className="col-span-2 text-right">Score</span>
              </div>

              <div className="divide-y divide-swiss-grid border-b border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                {result.breakdown.map((axis, idx) => {
                  const isNotScored = axis.score === null || axis.score === undefined;
                  const isRoleRec =
                    axis.key === 'role_alignment' && isNotScored && recommendedRoles.length > 0;
                  const topFit = isRoleRec
                    ? Math.round(Number(recommendedRoles[0]?.fit_score) || 0)
                    : null;
                  const axisTone = getScoreTone(isRoleRec ? topFit : axis.score);
                  const noteText =
                    axis.note || (axis.key === 'role_alignment' ? roleNote : null);
                  const weightedPts = ledgerMap[axis.key]?.weighted_points;
                  const estGain = projectedGainByAxis[axis.key] || 0;
                  const barPct = isRoleRec
                    ? Math.min(100, Math.max(0, topFit))
                    : isNotScored
                      ? 0
                      : Math.min(100, Math.max(0, Number(axis.score)));
                  const gapPts =
                    !isNotScored && typeof axis.score === 'number'
                      ? Math.max(0, Math.round((100 - axis.score) * 10) / 10)
                      : null;

                  return (
                    <div
                      key={axis.key}
                      className="grid grid-cols-1 gap-2 py-3.5 transition-colors hover:bg-swiss-tint/50 dark:hover:bg-swiss-darkTint/50 md:grid-cols-12 md:items-center md:gap-4 md:px-1"
                    >
                      <div className="flex items-baseline gap-2.5 md:col-span-4">
                        <span className="font-mono text-[10px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                            {axis.label}
                          </span>
                          {estGain > 0 && (
                            <span className="ml-2 font-mono text-[9px] font-semibold text-swiss-red">
                              +{estGain.toFixed(1)} est.
                            </span>
                          )}
                          {isRoleRec && (
                            <span className="ml-2 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-swiss-cobalt">
                              Top Fit
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="hidden text-right md:col-span-1 md:block">
                        <span className="font-mono text-[11px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                          {axis.weight > 0 ? `${Math.round(axis.weight * 100)}%` : '—'}
                        </span>
                      </div>

                      <div className="md:col-span-4">
                        <div className="sw-bar-track sw-bar-track-ticks">
                          <div
                            className={`sw-bar-fill ${isRoleRec ? 'bg-swiss-cobalt' : axisTone.bar}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        {isNotScored && noteText && (
                          <p className="mt-1.5 font-mono text-[10px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                            {noteText}
                          </p>
                        )}
                      </div>

                      <div className="hidden text-right md:col-span-1 md:block">
                        <span className="font-mono text-[11px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                          {typeof weightedPts === 'number' ? weightedPts.toFixed(1) : '—'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 md:col-span-2 md:flex-col md:items-end md:gap-0">
                        <span className="font-mono text-[10px] text-swiss-grey md:hidden">
                          {axis.weight > 0 ? `WT ${Math.round(axis.weight * 100)}%` : 'REC ONLY'}
                          {gapPts !== null && gapPts > 0 ? ` · −${gapPts.toFixed(0)} gap` : ''}
                        </span>
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${isRoleRec ? 'text-swiss-cobalt' : axisTone.text
                            }`}
                        >
                          {isRoleRec
                            ? `${topFit}%`
                            : isNotScored
                              ? 'REC'
                              : `${Number(axis.score).toFixed(0)}%`}
                        </span>
                        {!isNotScored && (
                          <span className="hidden font-mono text-[9px] uppercase tracking-[0.08em] text-swiss-grey dark:text-swiss-darkGrey md:block">
                            {axisTone.label}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 02: Recommended Roles Editorial Comparison */}
            {recommendedRoles.length > 0 && (
              <section className="mt-9">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="sw-eyebrow">
                    <span className="sw-index">02</span>
                    <h4 className="sw-section-title">Recommended Roles</h4>
                  </div>
                  <span className="sw-label">Comparative Core-Skill Alignment</span>
                </div>

                <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                  {recommendedRoles.map((r, i) => {
                    const fit = Math.max(0, Math.min(100, Math.round(Number(r.fit_score) || 0)));
                    const fitTone = getScoreTone(fit);
                    const matchedCore = Array.isArray(r.matched_core_skills) ? r.matched_core_skills : [];
                    const missingCore = Array.isArray(r.missing_core_skills) ? r.missing_core_skills : [];
                    const totalCore = matchedCore.length + missingCore.length;

                    return (
                      <div
                        key={`${r.role}-${i}`}
                        className={`grid grid-cols-1 gap-4 py-4 md:grid-cols-12 md:items-start ${i === 0 ? 'bg-swiss-tint/45 px-3 -mx-3 dark:bg-swiss-darkTint/40' : ''
                          }`}
                      >
                        <div className="md:col-span-4">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-[10px] font-bold text-swiss-red">
                              0{i + 1}
                            </span>
                            <div>
                              <h5 className="text-sm font-bold leading-snug tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
                                {r.role}
                              </h5>
                              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-swiss-grey dark:text-swiss-darkGrey">
                                {r.fit_label || fitTone.label}
                                {totalCore > 0 ? ` · ${matchedCore.length}/${totalCore} Core` : ''}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-3 md:pt-1">
                          <div className="flex items-center gap-3">
                            <div className="sw-bar-track sw-bar-track-ticks flex-1">
                              <div className={`sw-bar-fill ${fitTone.bar}`} style={{ width: `${fit}%` }} />
                            </div>
                            <span className={`w-11 text-right font-mono text-sm font-bold tabular-nums ${fitTone.text}`}>
                              {fit}%
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2 md:col-span-5">
                          <div>
                            <p className="sw-label mb-1 text-swiss-green dark:text-[#4DD09C]">Matched</p>
                            <p className="font-mono text-[10px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                              {matchedCore.length ? matchedCore.join(', ') : '—'}
                            </p>
                          </div>
                          <div>
                            <p className="sw-label mb-1 text-swiss-red dark:text-[#F26B68]">Missing</p>
                            <p className="font-mono text-[10px] leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
                              {missingCore.length ? missingCore.join(', ') : 'None'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* JD Requirement Matrix */}
            {(matched.length > 0 || partial.length > 0 || missing.length > 0) && (
              <section className="mt-9">
                <div className="mb-4 sw-eyebrow">
                  <span className="sw-index">02</span>
                  <h4 className="sw-section-title">Requirement Matrix</h4>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {matched.length > 0 && (
                    <div className="border-t-2 border-swiss-green pt-3">
                      <p className="sw-label mb-2 text-swiss-green dark:text-[#4DD09C]">
                        Matched ({matched.length})
                      </p>
                      <p className="font-mono text-[11px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                        {matched.join(' · ')}
                      </p>
                    </div>
                  )}
                  {partial.length > 0 && (
                    <div className="border-t-2 border-swiss-amber pt-3">
                      <p className="sw-label mb-2 text-[#A86B0A] dark:text-[#F0AF3A]">
                        Partial ({partial.length})
                      </p>
                      <p className="font-mono text-[11px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                        {partial.join(' · ')}
                      </p>
                    </div>
                  )}
                  {missing.length > 0 && (
                    <div className="border-t-2 border-swiss-red pt-3">
                      <p className="sw-label mb-2 text-swiss-red dark:text-[#F26B68]">
                        Missing ({missing.length})
                      </p>
                      <p className="font-mono text-[11px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                        {missing.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Section 03: Priority Notes & Interview Focus */}
            {(result.recommendations?.length > 0 || result.interviewPrep?.length > 0) && (
              <section className="mt-9 border-t border-swiss-grid pt-7 dark:border-swiss-darkGrid">
                <div className="mb-4 sw-eyebrow">
                  <span className="sw-index">03</span>
                  <h4 className="sw-section-title">Editorial Directives</h4>
                </div>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                  {result.recommendations?.length > 0 && (
                    <div className={result.interviewPrep?.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}>
                      <p className="sw-label mb-2.5">Priority Improvements</p>
                      <ol className="divide-y divide-swiss-grid border-t border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                        {result.recommendations.map((rec, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 py-3 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk"
                          >
                            <span className="font-mono text-[10px] font-bold text-swiss-red">
                              0{i + 1}
                            </span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {result.interviewPrep?.length > 0 && (
                    <div className={result.recommendations?.length > 0 ? 'md:col-span-5' : 'md:col-span-12'}>
                      <p className="sw-label mb-2.5">Interview Preparation</p>
                      <ul className="divide-y divide-swiss-grid border-t border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                        {result.interviewPrep.map((tip, i) => (
                          <li
                            key={i}
                            className="py-3 text-xs leading-relaxed text-swiss-grey dark:text-swiss-darkGrey"
                          >
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Utility Action Row */}
            <div className="no-print mt-8 flex flex-wrap items-center gap-2 border-t border-swiss-grid pt-5 dark:border-swiss-darkGrid">
              {onAttachForJd && result.mode === 'resume_only' && (
                <button type="button" onClick={onAttachForJd} className="sw-btn-red">
                  <Target className="h-3 w-3" />
                  Compare With JD
                </button>
              )}
              <button type="button" onClick={() => setActiveTab('verifier')} className="sw-btn-red">
                <ShieldCheck className="h-3 w-3" />
                Verify ATS with AI
              </button>
              <button type="button" onClick={openAnalytics} className="sw-btn-primary">
                Full API Analytics
              </button>
              <button type="button" onClick={handleCopySummary} className="sw-btn">
                <Copy className="h-3 w-3" />
                Copy Summary
              </button>
              <button type="button" onClick={() => window.print()} className="sw-btn">
                <Printer className="h-3 w-3" />
                Print Report
              </button>
              {onRerun && (
                <button type="button" onClick={onRerun} className="sw-btn">
                  <RotateCcw className="h-3 w-3" />
                  Re-run
                </button>
              )}
            </div>
          </>
        )}

        {/* Section 04: Five Free-Tier AI Insight Actions */}
        <AiProviderBar
          key={cardKey || fileName || 'ai-bar'}
          resumeText={extractedText}
          result={result}
          jdText={jdText}
          onNotify={onNotify}
        />
      </div>
    </article>
  );
}
