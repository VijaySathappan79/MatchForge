import React, { useState } from 'react';
import { Code2, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { copyToClipboard, getScoreTone } from '../lib/utils';

function humanizeKey(key = '') {
  return String(key)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function asText(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'object') {
    return (
      val.next_step ||
      val.evidence_and_root_cause ||
      val.message ||
      val.detail ||
      val.description ||
      val.recommendation ||
      val.action ||
      val.text ||
      val.rule ||
      JSON.stringify(val)
    );
  }
  return String(val);
}

function toArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'object') {
    return Object.entries(val).map(([k, v]) => `${humanizeKey(k)}: ${asText(v)}`);
  }
  return [String(val)];
}

function ExpandableHeader({ index, title, count, expanded, onToggle, rightMeta }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="flex w-full items-center justify-between gap-3 border-b border-swiss-grid pb-2.5 text-left transition-colors hover:border-swiss-graphite dark:border-swiss-darkGrid dark:hover:border-swiss-darkInk"
    >
      <div className="sw-eyebrow">
        <span className="sw-index">{index}</span>
        <h4 className="sw-section-title">
          {title}
          {count !== undefined && (
            <span className="ml-2 font-mono text-[10px] font-normal text-swiss-grey dark:text-swiss-darkGrey">
              ({count})
            </span>
          )}
        </h4>
      </div>
      <div className="flex items-center gap-3">
        {rightMeta}
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-swiss-grey" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-swiss-grey" />
        )}
      </div>
    </button>
  );
}

export default function ApiAnalyticsDashboard({ data, normalized }) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [openSections, setOpenSections] = useState({
    keywords: true,
    entities: true,
    guidance: true,
  });

  const toggle = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleCopy = async (text, id) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  if (!data || typeof data !== 'object') {
    return (
      <div className="sw-tint mt-4 p-4 text-xs text-swiss-grey dark:text-swiss-darkGrey">
        No API response data available.
      </div>
    );
  }

  const overallScore =
    typeof data.overall_score === 'number'
      ? data.overall_score
      : typeof normalized?.overallScore === 'number'
        ? normalized.overallScore
        : null;
  const projectedScore =
    typeof data.projected_score === 'number'
      ? data.projected_score
      : typeof normalized?.projectedScore === 'number'
        ? normalized.projectedScore
        : null;

  const detection = data.resume_detection || {};
  const signals = detection.signals || {};
  const locale = data.locale_status || {};
  const proj = data.projected_score_breakdown || {};
  const perGains = Array.isArray(proj.per_suggestion_gains) ? proj.per_suggestion_gains : [];
  const ledger =
    data.score_ledger && typeof data.score_ledger === 'object'
      ? Object.entries(data.score_ledger)
      : [];
  const profile = data.inferred_profile || {};
  const topRoles = Array.isArray(profile.top_roles) ? profile.top_roles : [];
  const recommendedRoles = Array.isArray(data.recommended_roles)
    ? data.recommended_roles
    : Array.isArray(normalized?.recommendedRoles)
      ? normalized.recommendedRoles
      : [];
  const entities =
    data.extracted_entities && typeof data.extracted_entities === 'object'
      ? Object.entries(data.extracted_entities).filter(
          ([, vals]) => Array.isArray(vals) && vals.length > 0
        )
      : [];
  const keywords = Array.isArray(data.weighted_keywords) ? data.weighted_keywords : [];
  const jobAlign = data.job_alignment || null;

  const strengths = toArray(data.strengths);
  const gaps = toArray(data.gaps);
  const structure = data.structure_audit || {};
  const impact = data.impact_analysis || {};
  const evidence = data.evidence_consistency || {};
  const ocr = data.ocr_hygiene || {};
  const contact = data.contact_findings || {};
  const parsingIssues = toArray(data.parsing_issues);
  const inconsistencies = toArray(data.inconsistencies);
  const suggestions = toArray(data.suggestions);

  const ai = data.ai_intelligence || {};
  const guidance = ai.ai_guidance || {};
  const provider = ai.provider_status || {};
  const limitations = toArray(data.limitations);
  const bulletRewrites = Array.isArray(guidance.bullet_rewrites) ? guidance.bullet_rewrites : [];

  const detectedContacts = Array.isArray(contact.detected)
    ? contact.detected.map((c) => [asText(c), ''])
    : contact.detected && typeof contact.detected === 'object'
      ? Object.entries(contact.detected)
      : [];

  return (
    <div className="mt-7 space-y-9">
      {/* Editorial Report Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
        <div>
          <span className="sw-label text-swiss-red">Technical Editorial Report</span>
          <p className="mt-1 font-mono text-[11px] text-swiss-grey dark:text-swiss-darkGrey">
            ATSEval Complete Diagnostic Breakdown
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showRawJson && (
            <button
              type="button"
              onClick={() => handleCopy(JSON.stringify(data, null, 2), 'raw-json')}
              className="sw-btn"
            >
              {copiedId === 'raw-json' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedId === 'raw-json' ? 'Copied' : 'Copy JSON'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRawJson((s) => !s)}
            className="sw-btn"
          >
            <Code2 className="h-3 w-3" />
            {showRawJson ? 'Hide Raw JSON' : 'View Raw JSON'}
          </button>
        </div>
      </div>

      {showRawJson && (
        <div className="sw-tint p-4">
          <pre className="max-h-80 overflow-auto font-mono text-[10px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}

      {/* A.01 Key Metrics */}
      <section>
        <div className="sw-eyebrow mb-3">
          <span className="sw-index">A.01</span>
          <h4 className="sw-section-title">Key Metrics</h4>
        </div>
        <div className="grid grid-cols-2 border-l border-t border-swiss-grid dark:border-swiss-darkGrid sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: 'Overall',
              val: overallScore !== null ? `${overallScore.toFixed(1)}` : '—',
              sub: 'out of 100',
              cls: getScoreTone(overallScore).text,
            },
            {
              label: 'Projected',
              val: projectedScore !== null ? `${projectedScore.toFixed(1)}` : '—',
              sub: 'with fixes',
              cls: 'text-swiss-green dark:text-[#4DD09C]',
            },
            {
              label: 'Max Gain',
              val: typeof proj.total_gain === 'number' ? `+${proj.total_gain.toFixed(1)}` : '—',
              sub: 'rubric pts',
              cls: 'text-swiss-cobalt',
            },
            {
              label: 'Experience',
              val: profile.estimated_years_experience != null ? `${profile.estimated_years_experience}y` : '—',
              sub: 'work only',
              cls: 'text-swiss-graphite dark:text-swiss-darkInk',
            },
            {
              label: 'Signals',
              val: detection.signals_found != null ? `${detection.signals_found}/4` : '—',
              sub: detection.is_resume === false ? 'rejected' : 'accepted',
              cls: 'text-swiss-graphite dark:text-swiss-darkInk',
            },
            {
              label: 'Locale',
              val: String(locale.language || 'en').toUpperCase(),
              sub: typeof locale.confidence === 'number' ? `${Math.round(locale.confidence * 100)}% conf` : 'detected',
              cls: 'text-swiss-graphite dark:text-swiss-darkInk',
            },
          ].map((k) => (
            <div
              key={k.label}
              className="border-b border-r border-swiss-grid p-3.5 dark:border-swiss-darkGrid"
            >
              <p className="sw-label">{k.label}</p>
              <p className={`mt-1.5 font-mono text-2xl font-bold leading-none tabular-nums ${k.cls}`}>
                {k.val}
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-swiss-grey/80 dark:text-swiss-darkGrey/80">
                {k.sub}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Strengths & Gaps */}
      {(strengths.length > 0 || gaps.length > 0) && (
        <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {strengths.length > 0 && (
            <div className="border-t-2 border-swiss-green pt-3">
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="sw-label text-swiss-green dark:text-[#4DD09C]">Verified Strengths</span>
                <span className="font-mono text-[10px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                  0{strengths.length}
                </span>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                {strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-swiss-green">+</span>
                    <span>{asText(s)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {gaps.length > 0 && (
            <div className="border-t-2 border-swiss-red pt-3">
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="sw-label text-swiss-red dark:text-[#F26B68]">Identified Gaps</span>
                <span className="font-mono text-[10px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                  0{gaps.length}
                </span>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                {gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-swiss-red">−</span>
                    <span>{asText(g)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* A.02 Signals & A.03 Classifier Role Confidence */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="sw-eyebrow mb-3">
            <span className="sw-index">A.02</span>
            <h4 className="sw-section-title">Resume Signals</h4>
          </div>
          <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
            {Object.keys(signals).length > 0 ? (
              Object.entries(signals).map(([k, ok]) => (
                <div key={k} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="text-swiss-graphite dark:text-swiss-darkInk">{humanizeKey(k)}</span>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
                      ok ? 'text-swiss-green dark:text-[#4DD09C]' : 'text-swiss-red dark:text-[#F26B68]'
                    }`}
                  >
                    {ok ? 'PASS' : 'MISS'}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-2.5 text-xs text-swiss-grey dark:text-swiss-darkGrey">
                {detection.message || 'Accepted'}
              </p>
            )}
          </div>
          {detection.reason && (
            <p className="mt-2 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
              {detection.reason}
            </p>
          )}
        </div>

        <div className="md:col-span-7">
          <div className="sw-eyebrow mb-3">
            <span className="sw-index">A.03</span>
            <h4 className="sw-section-title">Classifier Role Confidence</h4>
          </div>
          {topRoles.length > 0 ? (
            <div className="space-y-3 border-y border-swiss-grid py-3.5 dark:border-swiss-darkGrid">
              {topRoles.slice(0, 5).map((r, i) => {
                const pct = Math.round((Number(r.confidence) || 0) * 100);
                return (
                  <div key={i} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-5 truncate font-medium text-swiss-graphite dark:text-swiss-darkInk">
                      {r.role}
                    </span>
                    <div className="col-span-5">
                      <div className="sw-bar-track sw-bar-track-ticks">
                        <div className="sw-bar-fill bg-swiss-cobalt" style={{ width: `${Math.max(2, pct)}%` }} />
                      </div>
                    </div>
                    <span className="col-span-2 text-right font-mono font-bold tabular-nums text-swiss-cobalt">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="border-y border-swiss-grid py-3 text-xs dark:border-swiss-darkGrid">
              {profile.likely_role || 'Not inferred'}
            </p>
          )}
          {profile.experience_derivation && (
            <p className="mt-2 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
              {profile.experience_derivation}
            </p>
          )}
        </div>
      </section>

      {/* A.04 Recommended Roles */}
      {recommendedRoles.length > 0 && (
        <section>
          <div className="sw-eyebrow mb-3">
            <span className="sw-index">A.04</span>
            <h4 className="sw-section-title">Recommended Roles to Apply</h4>
          </div>
          <div className="overflow-x-auto border-y border-swiss-grid dark:border-swiss-darkGrid">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-swiss-graphite font-mono text-[9px] uppercase tracking-[0.14em] text-swiss-grey dark:border-swiss-darkInk dark:text-swiss-darkGrey">
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="px-2 py-2.5 text-right">Fit</th>
                  <th className="px-2 py-2.5">Suitability</th>
                  <th className="px-2 py-2.5">Matched Core</th>
                  <th className="py-2.5 pl-2">Missing Core</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-swiss-grid dark:divide-swiss-darkGrid">
                {recommendedRoles.map((r, i) => {
                  const fit = Math.round(Number(r.fit_score) || 0);
                  const tone = getScoreTone(fit);
                  return (
                    <tr key={`${r.role}-${i}`} className="align-top">
                      <td className="py-3 pr-3 font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                        <span className="mr-2 font-mono text-[10px] text-swiss-red">0{i + 1}</span>
                        {r.role}
                      </td>
                      <td className={`px-2 py-3 text-right font-mono font-bold tabular-nums ${tone.text}`}>
                        {fit}%
                      </td>
                      <td className="px-2 py-3">
                        <span className={`px-1.5 py-0.5 font-mono text-[9px] uppercase ${tone.badge}`}>
                          {r.fit_label || '—'}
                        </span>
                      </td>
                      <td className="px-2 py-3 font-mono text-[10px] text-swiss-green dark:text-[#4DD09C]">
                        {toArray(r.matched_core_skills).join(', ') || '—'}
                      </td>
                      <td className="py-3 pl-2 font-mono text-[10px] text-swiss-red dark:text-[#F26B68]">
                        {toArray(r.missing_core_skills).join(', ') || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* A.05 Score Gain Roadmap */}
      {perGains.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div className="sw-eyebrow">
              <span className="sw-index">A.05</span>
              <h4 className="sw-section-title">Projected Score Gain Roadmap</h4>
            </div>
            <span className="font-mono text-[11px] font-bold tabular-nums text-swiss-green dark:text-[#4DD09C]">
              +{typeof proj.total_gain === 'number' ? proj.total_gain.toFixed(2) : '0.00'} pts
            </span>
          </div>
          <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
            {perGains.map((g, i) => (
              <div key={i} className="grid grid-cols-1 gap-2 py-3 text-xs md:grid-cols-12 md:items-baseline">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-swiss-grey dark:text-swiss-darkGrey md:col-span-3">
                  {humanizeKey(g.category || 'gain')}
                </span>
                <span className="text-swiss-graphite dark:text-swiss-darkInk md:col-span-7">
                  {g.next_step || g.title}
                </span>
                <span className="font-mono font-bold tabular-nums text-swiss-green dark:text-[#4DD09C] md:col-span-2 md:text-right">
                  +{Number(g.estimated_gain ?? g.gain ?? 0).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Structure / Impact / Evidence / OCR & Contacts */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-6">
          {structure.structure_score != null && (
            <div className="border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid">
              <div className="mb-2 flex items-baseline justify-between">
                <span className="sw-label">Structure Audit</span>
                <span className={`font-mono text-xs font-bold tabular-nums ${getScoreTone(structure.structure_score).text}`}>
                  {structure.structure_score}/100 · {structure.structure_rating || 'N/A'}
                </span>
              </div>
              <p className="font-mono text-[10px] leading-relaxed text-swiss-green dark:text-[#4DD09C]">
                + {toArray(structure.detected_sections).map(asText).join(', ') || 'None'}
              </p>
              {toArray(structure.missing_sections).length > 0 && (
                <p className="mt-1 font-mono text-[10px] leading-relaxed text-swiss-red dark:text-[#F26B68]">
                  − {toArray(structure.missing_sections).map(asText).join(', ')}
                </p>
              )}
              {toArray(structure.top_three_fixes).length > 0 && (
                <ul className="mt-2.5 space-y-1 text-[11px] text-swiss-grey dark:text-swiss-darkGrey">
                  {toArray(structure.top_three_fixes).map((f, i) => (
                    <li key={i}>— {asText(f)}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid">
            <span className="sw-label">Impact Telemetry</span>
            <div className="mt-2.5 grid grid-cols-3 border-l border-t border-swiss-grid dark:border-swiss-darkGrid">
              <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
                <p className="font-mono text-xl font-bold tabular-nums text-swiss-green dark:text-[#4DD09C]">
                  {impact.quantified_bullets_count ?? 0}
                </p>
                <p className="sw-label mt-0.5">Quant</p>
              </div>
              <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
                <p className="font-mono text-xl font-bold tabular-nums text-swiss-cobalt">
                  {toArray(impact.strong_action_verbs_found).length}
                </p>
                <p className="sw-label mt-0.5">Verbs</p>
              </div>
              <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
                <p className="font-mono text-xl font-bold tabular-nums text-swiss-red dark:text-[#F26B68]">
                  {toArray(impact.weak_phrases_found).length}
                </p>
                <p className="sw-label mt-0.5">Weak</p>
              </div>
            </div>
            {toArray(impact.strong_action_verbs_found).length > 0 && (
              <p className="mt-2 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                Verbs: {toArray(impact.strong_action_verbs_found).slice(0, 12).map(asText).join(', ')}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="sw-label">Evidence Consistency</span>
              {evidence.relevance_score_out_of_10 != null && (
                <span className="font-mono text-xs font-bold tabular-nums text-swiss-cobalt">
                  {evidence.relevance_score_out_of_10}/10
                </span>
              )}
            </div>
            {toArray(evidence.cross_validated_skills).length > 0 && (
              <p className="font-mono text-[10px] leading-relaxed text-swiss-green dark:text-[#4DD09C]">
                Verified: {toArray(evidence.cross_validated_skills).map(asText).join(', ')}
              </p>
            )}
            {toArray(evidence.uncorroborated_skills).length > 0 && (
              <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-[#A86B0A] dark:text-[#F0AF3A]">
                Uncorroborated: {toArray(evidence.uncorroborated_skills).map(asText).join(', ')}
              </p>
            )}
          </div>

          <div className="border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="sw-label">OCR Hygiene &amp; Contacts</span>
              <span className="font-mono text-[10px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                {ocr.word_count ?? '—'}w · {ocr.estimated_pages ?? '—'}p · {toArray(ocr.issues).length} issues
              </span>
            </div>
            <div className="space-y-1 font-mono text-[10px]">
              {detectedContacts.map(([label, value], i) => (
                <div key={`${label}-${i}`} className="flex justify-between gap-2">
                  <span className="uppercase text-swiss-grey dark:text-swiss-darkGrey">{label}</span>
                  <span className="truncate text-swiss-green dark:text-[#4DD09C]">
                    {value ? String(value).replace(/\s+/g, ' ') : 'DETECTED'}
                  </span>
                </div>
              ))}
              {toArray(contact.not_found).length > 0 && (
                <p className="pt-1 text-swiss-grey dark:text-swiss-darkGrey">
                  Absent: {toArray(contact.not_found).map(asText).join(', ')}
                </p>
              )}
            </div>
            {toArray(ocr.issues).length > 0 && (
              <ul className="mt-2 space-y-0.5 text-[10px] text-swiss-red dark:text-[#F26B68]">
                {toArray(ocr.issues).slice(0, 4).map((iss, i) => (
                  <li key={i}>— {asText(iss)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* JD Alignment Telemetry */}
      {jobAlign && (
        <section>
          <p className="sw-label mb-2">JD Alignment Telemetry</p>
          <div className="grid grid-cols-2 border-l border-t border-swiss-grid dark:border-swiss-darkGrid sm:grid-cols-4">
            <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <p className="sw-label">JD Terms</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">{jobAlign.total_jd_terms ?? '—'}</p>
            </div>
            <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <p className="sw-label">JD Score</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-swiss-cobalt">
                {typeof jobAlign.jd_match_score === 'number' ? `${jobAlign.jd_match_score.toFixed(1)}%` : '—'}
              </p>
            </div>
            <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <p className="sw-label">Semantic</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-swiss-green dark:text-[#4DD09C]">
                {typeof jobAlign.semantic_similarity === 'number' ? `${Math.round(jobAlign.semantic_similarity * 100)}%` : '—'}
              </p>
            </div>
            <div className="border-b border-r border-swiss-grid p-3 dark:border-swiss-darkGrid">
              <p className="sw-label">Missing</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-swiss-red dark:text-[#F26B68]">
                {toArray(jobAlign.missing_requirements).length}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* A.06 Detailed Seven-Axis Ledger */}
      {ledger.length > 0 && (
        <section>
          <div className="sw-eyebrow mb-3">
            <span className="sw-index">A.06</span>
            <h4 className="sw-section-title">Detailed Seven-Axis Ledger</h4>
          </div>
          <div className="overflow-x-auto border-y border-swiss-grid dark:border-swiss-darkGrid">
            <table className="w-full min-w-[600px] border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-swiss-graphite font-mono text-[9px] uppercase tracking-[0.14em] text-swiss-grey dark:border-swiss-darkInk dark:text-swiss-darkGrey">
                  <th className="py-2.5 pr-3">Dimension</th>
                  <th className="px-2 py-2.5 text-right">Score</th>
                  <th className="px-2 py-2.5 text-right">Weight</th>
                  <th className="px-2 py-2.5 text-right">Points</th>
                  <th className="py-2.5 pl-4">Evidence / Deductions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-swiss-grid dark:divide-swiss-darkGrid">
                {ledger.map(([axisKey, item]) => {
                  const isRoleRec =
                    axisKey === 'role_alignment' && item.score == null && recommendedRoles.length > 0;
                  const topFit = isRoleRec ? Number(recommendedRoles[0]?.fit_score) || 0 : null;
                  const tone = getScoreTone(isRoleRec ? topFit : item.score);
                  return (
                    <tr key={axisKey} className="align-top">
                      <td className="py-3 pr-3 font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                        {humanizeKey(axisKey)}
                      </td>
                      <td className={`px-2 py-3 text-right font-mono font-bold tabular-nums ${isRoleRec ? 'text-swiss-cobalt' : tone.text}`}>
                        {isRoleRec
                          ? `${topFit.toFixed(0)}% fit`
                          : item.score == null
                            ? 'REC'
                            : Number(item.score).toFixed(1)}
                      </td>
                      <td className="px-2 py-3 text-right font-mono tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                        {Math.round((Number(item.weight) || 0) * 100)}%
                      </td>
                      <td className="px-2 py-3 text-right font-mono font-semibold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                        {Number(item.weighted_points || 0).toFixed(2)}
                      </td>
                      <td className="py-3 pl-4 text-[10px] leading-relaxed">
                        {toArray(item.evidence_used).length > 0 && (
                          <div className="text-swiss-graphite dark:text-swiss-darkInk">
                            {toArray(item.evidence_used).map(asText).join(' · ')}
                          </div>
                        )}
                        {toArray(item.deductions_or_bonuses).length > 0 && (
                          <div className="mt-0.5 text-swiss-red dark:text-[#F26B68]">
                            {toArray(item.deductions_or_bonuses).map(asText).join(' | ')}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* A.07 Weighted Keywords (Expandable) */}
      {keywords.length > 0 && (
        <section>
          <ExpandableHeader
            index="A.07"
            title="Weighted Keywords"
            count={keywords.length}
            expanded={openSections.keywords}
            onToggle={() => toggle('keywords')}
          />
          {openSections.keywords && (
            <div className="mt-2 overflow-x-auto border-b border-swiss-grid dark:border-swiss-darkGrid">
              <table className="w-full min-w-[540px] border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-swiss-grid font-mono text-[9px] uppercase tracking-[0.14em] text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
                    <th className="py-2 pr-3">Keyword</th>
                    <th className="px-2 py-2">Category</th>
                    <th className="px-2 py-2 text-right">Wt</th>
                    <th className="px-2 py-2 text-right">Freq</th>
                    <th className="px-2 py-2 text-right">Contrib</th>
                    <th className="py-2 pl-4">Sections</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-swiss-grid dark:divide-swiss-darkGrid">
                  {keywords.map((kw, i) => (
                    <tr key={`${kw.keyword}-${i}`}>
                      <td className="py-2 pr-3 font-mono font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                        {kw.keyword}
                        {kw.stuffing_flag && (
                          <span className="ml-1.5 bg-swiss-red px-1 font-mono text-[8px] font-bold uppercase text-white">
                            Stuff
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                        {humanizeKey(kw.category || 'skill')}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">
                        {Number(kw.weight || 0).toFixed(2)}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">
                        {kw.frequency ?? 1}×
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums text-swiss-green dark:text-[#4DD09C]">
                        +{Number(kw.score_contribution || 0).toFixed(2)}
                      </td>
                      <td className="py-2 pl-4 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                        {toArray(kw.sections_found).map(asText).join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* A.08 Extracted Entities (Expandable) */}
      {entities.length > 0 && (
        <section>
          <ExpandableHeader
            index="A.08"
            title="Extracted Entities"
            count={entities.length}
            expanded={openSections.entities}
            onToggle={() => toggle('entities')}
          />
          {openSections.entities && (
            <div className="divide-y divide-swiss-grid border-b border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
              {entities.map(([group, vals]) => (
                <div key={group} className="grid grid-cols-1 gap-2 py-2.5 md:grid-cols-12">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey md:col-span-3">
                    {group} ({vals.length})
                  </span>
                  <p className="font-mono text-[11px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk md:col-span-9">
                    {vals.map(asText).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Diagnostics */}
      {(parsingIssues.length > 0 || inconsistencies.length > 0 || suggestions.length > 0) && (
        <section className="border-t border-swiss-grid pt-4 dark:border-swiss-darkGrid">
          <p className="sw-label mb-2">Diagnostics &amp; Suggestions</p>
          <ul className="space-y-1 text-xs leading-relaxed">
            {parsingIssues.map((x, i) => (
              <li key={`p-${i}`} className="text-swiss-red dark:text-[#F26B68]">
                [Parse] {asText(x)}
              </li>
            ))}
            {inconsistencies.map((x, i) => (
              <li key={`i-${i}`} className="text-[#A86B0A] dark:text-[#F0AF3A]">
                [Consistency] {asText(x)}
              </li>
            ))}
            {suggestions.map((x, i) => (
              <li key={`s-${i}`} className="text-swiss-graphite dark:text-swiss-darkInk">
                — {asText(x)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* A.09 Backend AI & RAG Guidance (Expandable) */}
      {(guidance.rag_guidance_summary || provider.provider || bulletRewrites.length > 0) && (
        <section>
          <ExpandableHeader
            index="A.09"
            title="Backend AI & RAG Guidance"
            expanded={openSections.guidance}
            onToggle={() => toggle('guidance')}
            rightMeta={
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey">
                {guidance.career_stage || ''} {provider.provider ? `· ${provider.provider}` : ''}
              </span>
            }
          />
          {openSections.guidance && (
            <div className="mt-4 space-y-4">
              {guidance.rag_guidance_summary && (
                <div className="sw-tint p-4 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  {guidance.rag_guidance_summary}
                </div>
              )}

              {bulletRewrites.length > 0 && (
                <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
                  {bulletRewrites.map((rw, i) => {
                    if (typeof rw === 'string' || !rw || typeof rw !== 'object') {
                      return (
                        <div key={i} className="py-3 text-xs">
                          {asText(rw)}
                        </div>
                      );
                    }
                    const original = rw.original_bullet || rw.original || '';
                    const improved = rw.improved_rewrite || rw.improved || rw.rewrite || '';
                    const rationale = rw.rationale || '';
                    return (
                      <div key={i} className="space-y-2.5 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[10px] font-bold text-swiss-red">
                              RW.0{i + 1}
                            </span>
                            {rw.fabricated_facts === false && (
                              <span className="border border-swiss-green/40 px-1.5 py-0.5 font-mono text-[9px] uppercase text-swiss-green dark:text-[#4DD09C]">
                                Truthful Placeholder
                              </span>
                            )}
                          </div>
                          {improved && (
                            <button
                              type="button"
                              onClick={() => handleCopy(improved, `rw-${i}`)}
                              className="sw-btn h-7 px-2.5 text-[9px]"
                            >
                              {copiedId === `rw-${i}` ? 'Copied' : 'Copy'}
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="border-l-2 border-swiss-grid pl-3 dark:border-swiss-darkGrid">
                            <p className="sw-label mb-1">Original</p>
                            <p className="text-[11px] leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
                              {original}
                            </p>
                          </div>
                          <div className="border-l-2 border-swiss-green pl-3">
                            <p className="sw-label mb-1 text-swiss-green dark:text-[#4DD09C]">Improved</p>
                            <p className="text-[11px] font-medium leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                              {improved}
                            </p>
                          </div>
                        </div>
                        {rationale && (
                          <p className="font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                            Rationale: {rationale}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {toArray(guidance.rag_sources).length > 0 && (
                <p className="font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                  Sources: {toArray(guidance.rag_sources).map(asText).join(' · ')}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Limitations & Disclaimer */}
      {(limitations.length > 0 || data.disclaimer) && (
        <footer className="border-t border-swiss-grid pt-4 font-mono text-[10px] leading-relaxed text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
          {[...limitations, data.disclaimer].filter(Boolean).join(' ')}
        </footer>
      )}
    </div>
  );
}
