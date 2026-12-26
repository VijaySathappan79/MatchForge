import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Loader2, RotateCcw, Copy, Check, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { AI_PROVIDERS, runAtsVerifier } from '../lib/aiProviders';
import { copyToClipboard } from '../lib/utils';
import { ModelSymbol } from './BrandLogos';
import { useMotion } from './motion/MotionProvider';

export default function AtsVerifierPanel({ resumeText, result, jdText = '', onNotify }) {
  const { signalCompanion } = useMotion();
  const [preferred, setPreferred] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleVerify = async () => {
    setError('');
    setLoading(true);
    signalCompanion('ai_insights', 'Auditing ATS compatibility…');
    try {
      const data = await runAtsVerifier({
        resumeText,
        result,
        jdText,
        preferredProvider: preferred,
      });
      if (!mountedRef.current) return;
      setReport(data);
      signalCompanion('success', 'ATS audit complete.', 3800);
      onNotify?.({
        type: 'success',
        message: `ATS verified by ${data._verifier?.name || 'AI'} (${data._verifier?.elapsedSec}s).`,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      const msg = err?.message || 'Verification failed.';
      signalCompanion('error', 'Verification needs attention.', 4200);
      setError(msg);
      onNotify?.({ type: 'error', message: msg });
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!report) return;
    const ok = await copyToClipboard(JSON.stringify(report, null, 2));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const verdict = String(report?.verdict || '').toUpperCase();
  const verdictMeta = verdict.includes('DISPUT')
    ? {
      cls: 'border-swiss-red bg-swiss-red/10 text-swiss-red',
      Icon: XCircle,
      bar: '#E53935',
    }
    : verdict.includes('MINOR') || verdict.includes('ADJUST')
      ? {
        cls: 'border-swiss-amber bg-swiss-amber/10 text-swiss-amber dark:text-[#F0AF3A]',
        Icon: AlertTriangle,
        bar: '#D99016',
      }
      : {
        cls: 'border-swiss-green bg-swiss-green/10 text-swiss-green dark:text-[#4DD09C]',
        Icon: CheckCircle2,
        bar: '#16845B',
      };

  const scoreCheck = report?.score_assessment || {};
  const atsevalScore =
    typeof result?.overallScore === 'number'
      ? Math.round(result.overallScore)
      : Number(scoreCheck.atseval_score ?? 0);
  const minExp = Math.max(0, Math.min(100, Number(scoreCheck.ai_expected_min ?? atsevalScore)));
  const maxExp = Math.max(minExp, Math.min(100, Number(scoreCheck.ai_expected_max ?? atsevalScore)));
  const axisChecks = Array.isArray(report?.axis_checks) ? report.axis_checks : [];
  const discrepancies = Array.isArray(report?.key_discrepancies) ? report.key_discrepancies : [];
  const corrections = Array.isArray(report?.recommended_corrections) ? report.recommended_corrections : [];
  const verifier = report?._verifier;

  const axisBadge = (st = '') => {
    const u = String(st).toUpperCase();
    if (u.includes('DISPUT')) return 'border-swiss-red/40 bg-swiss-red/10 text-swiss-red';
    if (u.includes('WARN')) return 'border-swiss-amber/45 bg-swiss-amber/10 text-swiss-amber dark:text-[#F0AF3A]';
    return 'border-swiss-green/45 bg-swiss-green/10 text-swiss-green dark:text-[#4DD09C]';
  };

  return (
    <section className="mt-7 space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-swiss-grid pb-5 dark:border-swiss-darkGrid">
        <div>
          <div className="sw-eyebrow mb-1.5">
            <span className="sw-index">VF</span>
            <h4 className="sw-section-title">Independent AI ATS Verifier</h4>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
            Reviews strictly <strong>ATS compatibility, parseability, section structure, and keyword indexing</strong> (not candidate seniority) against ATSEval&apos;s score — with automatic multi-model fallback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={preferred}
            onChange={(e) => setPreferred(e.target.value)}
            disabled={loading}
            aria-label="Choose AI verifier model"
            className="h-8 border border-swiss-grid bg-swiss-tint px-2.5 font-mono text-[10px] font-semibold text-swiss-graphite focus:border-swiss-red focus:outline-none dark:border-swiss-darkGrid dark:bg-swiss-darkTint dark:text-swiss-darkInk"
          >
            <option value="auto">Auto-Select (Fastest + Fallback)</option>
            {AI_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                Verify with {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleVerify}
            disabled={loading || !resumeText}
            className="sw-btn-red"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Auditing…
              </>
            ) : report ? (
              <>
                <RotateCcw className="h-3 w-3" />
                Re-verify ATS
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify ATS Score
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-swiss-red/35 border-l-[3px] border-l-swiss-red bg-swiss-red/5 px-4 py-3 text-xs text-swiss-graphite dark:text-swiss-darkInk">
          <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-red">
            ERROR
          </span>
          {error}
        </div>
      )}

      {/* Empty prompt state */}
      {!report && !loading && !error && (
        <div className="grid grid-cols-1 gap-4 border border-dashed border-swiss-grid bg-swiss-tint/60 p-6 dark:border-swiss-darkGrid dark:bg-swiss-darkTint/50 sm:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-graphite dark:text-swiss-darkInk">
              01 · Score Calibration
            </p>
            <p className="mt-1 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
              Tests whether ATSEval&apos;s {atsevalScore}% score matches real resume evidence or is inflated/harsh.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-graphite dark:text-swiss-darkInk">
              02 · Axis Sanity Check
            </p>
            <p className="mt-1 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
              Independently flags individual axes with WARN or DISPUTED status.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-graphite dark:text-swiss-darkInk">
              03 · Role Cross-Check
            </p>
            <p className="mt-1 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
              Confirms whether recommended roles truly fit the candidate&apos;s projects and stack.
            </p>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="border border-swiss-grid bg-swiss-tint p-5 dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
          <div className="flex items-center gap-3">
            <Loader2 className="h-4 w-4 animate-spin text-swiss-red" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-swiss-graphite dark:text-swiss-darkInk">
              Cross-checking ATSEval report against resume text…
            </span>
          </div>
          <div className="mt-4 space-y-2 animate-pulse">
            <div className="h-3 w-2/3 bg-swiss-grid dark:bg-swiss-darkGrid" />
            <div className="h-2.5 w-full bg-swiss-grid/80 dark:bg-swiss-darkGrid/80" />
            <div className="h-2.5 w-4/5 bg-swiss-grid/60 dark:bg-swiss-darkGrid/60" />
          </div>
        </div>
      )}

      {/* Verification Report */}
      {report && !loading && (
        <div
          className="animate-swiss-enter relative overflow-hidden border border-swiss-grid bg-swiss-white p-5 dark:border-swiss-darkGrid dark:bg-swiss-darkSurface sm:p-6"
          style={{ borderTopWidth: '3px', borderTopColor: verifier?.accentHex || verdictMeta.bar }}
        >
          {/* Watermark */}
          {verifier && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 top-6 select-none font-black uppercase leading-none tracking-[-0.05em] opacity-[0.04] dark:opacity-[0.055]"
              style={{ fontSize: 'clamp(38px, 7vw, 84px)', color: verifier.accentHex }}
            >
              VERIFIED · {verifier.watermark}
            </div>
          )}

          <div className="relative z-10 space-y-6">
            {/* Top Verdict Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${verdictMeta.cls}`}>
                  <verdictMeta.Icon className="h-3.5 w-3.5" />
                  {verdict || 'VERIFIED'}
                </span>
                {report.confidence_percent != null && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                    {report.confidence_percent}% Verifier Confidence
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {verifier && (
                  <span className="inline-flex items-center gap-1.5 border border-swiss-grid px-2 py-1 font-mono text-[9.5px] text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
                    <ModelSymbol id={verifier.id} className="h-3.5 w-3.5" />
                    {verifier.name} · {verifier.elapsedSec}s
                    {verifier.fallbackUsed ? ' (fallback)' : ''}
                  </span>
                )}
                <button type="button" onClick={handleCopy} className="sw-btn">
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy Audit'}
                </button>
              </div>
            </div>

            {/* Score Range Calibration Meter */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
              <div className="md:col-span-5">
                <p className="sw-label">Calibration Comparison</p>
                <div className="mt-2 flex items-baseline gap-4">
                  <div>
                    <p className="font-mono text-[9px] uppercase text-swiss-grey">ATSEval</p>
                    <p className="font-mono text-3xl font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                      {atsevalScore}%
                    </p>
                  </div>
                  <div className="h-8 w-px bg-swiss-grid dark:bg-swiss-darkGrid" />
                  <div>
                    <p className="font-mono text-[9px] uppercase text-swiss-grey">AI Expected Band</p>
                    <p className="font-mono text-2xl font-bold tabular-nums text-swiss-cobalt">
                      {minExp}–{maxExp}%
                    </p>
                  </div>
                </div>
                {scoreCheck.direction && (
                  <p className="mt-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-swiss-grey dark:text-swiss-darkGrey">
                    Alignment: <span className="text-swiss-graphite dark:text-swiss-darkInk">{scoreCheck.direction}</span>
                  </p>
                )}
              </div>

              <div className="space-y-3 md:col-span-7">
                <div className="sw-bar-track sw-bar-track-ticks h-2.5">
                  {/* AI Expected Band */}
                  <div
                    className="absolute inset-y-0 bg-swiss-cobalt/30"
                    style={{
                      left: `${minExp}%`,
                      width: `${Math.max(3, maxExp - minExp)}%`,
                    }}
                  />
                  {/* ATSEval actual marker */}
                  <div
                    className="absolute inset-y-0 w-[3px] bg-swiss-red"
                    style={{ left: `min(calc(${Math.max(0, Math.min(100, atsevalScore))}% - 1px), calc(100% - 3px))` }}
                    title={`ATSEval: ${atsevalScore}%`}
                  />
                </div>
                <div className="sw-ruler">
                  <span>0</span>
                  <span>25</span>
                  <span>50</span>
                  <span>75</span>
                  <span>100</span>
                </div>
                {scoreCheck.rationale && (
                  <p className="text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                    {scoreCheck.rationale}
                  </p>
                )}
              </div>
            </div>

            {/* Axis Sanity Check Table */}
            {axisChecks.length > 0 && (
              <div>
                <p className="sw-label mb-2.5">Axis Sanity Checks</p>
                <div className="divide-y divide-swiss-grid border border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                  {axisChecks.map((ax, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-12 sm:items-center">
                      <div className="sm:col-span-3">
                        <p className="text-xs font-semibold text-swiss-graphite dark:text-swiss-darkInk">{ax.axis}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="font-mono text-xs tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                          {ax.atseval_score}
                        </span>
                      </div>
                      <div className="sm:col-span-2">
                        <span className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] ${axisBadge(ax.status)}`}>
                          {ax.status}
                        </span>
                      </div>
                      <div className="sm:col-span-5">
                        <p className="text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">{ax.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Role Alignment Cross-Check */}
            {report.role_alignment_check && (
              <div className="border-l-[3px] border-l-swiss-cobalt bg-swiss-cobalt/[0.04] px-4 py-3 dark:bg-swiss-cobalt/[0.08]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-swiss-cobalt">
                    Role Cross-Check
                  </span>
                  <span className="border border-swiss-cobalt/30 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-swiss-cobalt">
                    {report.role_alignment_check.agrees ? 'AGREES' : 'SUGGESTS ALTERNATIVE'}
                  </span>
                  {report.role_alignment_check.recommended_top_role && (
                    <span className="text-xs font-bold text-swiss-graphite dark:text-swiss-darkInk">
                      {report.role_alignment_check.recommended_top_role}
                    </span>
                  )}
                </div>
                {report.role_alignment_check.note && (
                  <p className="mt-1.5 text-xs text-swiss-grey dark:text-swiss-darkGrey">
                    {report.role_alignment_check.note}
                  </p>
                )}
              </div>
            )}

            {/* Discrepancies & Corrections */}
            {(discrepancies.length > 0 || corrections.length > 0) && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {discrepancies.length > 0 && (
                  <div>
                    <p className="sw-label mb-2 text-swiss-amber dark:text-[#F0AF3A]">Key Discrepancies</p>
                    <ul className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
                      {discrepancies.map((d, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-swiss-amber dark:text-[#F0AF3A]">!</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {corrections.length > 0 && (
                  <div>
                    <p className="sw-label mb-2 text-swiss-green dark:text-[#4DD09C]">Recommended Corrections</p>
                    <ol className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
                      {corrections.map((c, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-swiss-green dark:text-[#4DD09C]">0{i + 1}</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
