import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Copy, Check, RotateCcw } from 'lucide-react';
import { AI_PROVIDERS, runAiProviderAnalysis } from '../lib/aiProviders';
import { copyToClipboard } from '../lib/utils';
import { ModelSymbol } from './BrandLogos';
import { useMotion } from './motion/MotionProvider';

export { ModelSymbol };

const META_STYLE = {
  gemini: { color: '#2457D6', code: 'M1', lensTag: 'Narrative' },
  groq: { color: '#10A37F', code: 'M2', lensTag: 'Scorecard' },
  qwen: { color: '#5B4FE9', code: 'M3', lensTag: 'Tech Matrix' },
  openrouter: { color: '#0EA5E9', code: 'M4', lensTag: 'Strategy' },
  nvidia: { color: '#76B900', code: 'M5', lensTag: 'Claim Audit' },
};

function CopyBtn({ text, id, copiedKey, onCopy, label = 'Copy' }) {
  return (
    <button
      type="button"
      onClick={() => onCopy(text, id)}
      className="inline-flex shrink-0 items-center gap-1 border border-swiss-grid px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-swiss-grey transition-colors hover:border-swiss-graphite hover:text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkGrey dark:hover:border-swiss-darkInk dark:hover:text-white"
    >
      {copiedKey === id ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
      {copiedKey === id ? 'Copied' : label}
    </button>
  );
}

/* 1. GEMINI — Editorial Recruiter Brief */
function GeminiView({ data, copiedKey, onCopy }) {
  const roles = Array.isArray(data.best_roles) ? data.best_roles : [];
  const highlights = Array.isArray(data.story_highlights) ? data.story_highlights : [];
  const gaps = Array.isArray(data.positioning_gaps) ? data.positioning_gaps : [];
  const polish = Array.isArray(data.bullet_polish) ? data.bullet_polish : [];

  return (
    <div className="space-y-6">
      {data.narrative_pitch && (
        <div className="border-l-[3px] border-l-[#2457D6] bg-[#2457D6]/[0.04] px-4 py-3.5 dark:bg-[#2457D6]/[0.09]">
          <p className="mb-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#2457D6]">
            Recruiter Pitch · Forwarding Note
          </p>
          <p className="text-[13px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
            “{data.narrative_pitch}”
          </p>
        </div>
      )}

      {roles.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Narrative Role Fit</p>
          <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
            {roles.map((r, i) => {
              const pct = Math.max(0, Math.min(100, Number(r.match_percent ?? 0)));
              return (
                <div key={i} className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-12 sm:items-center">
                  <div className="sm:col-span-5">
                    <span className="font-mono text-[10px] text-[#2457D6]">0{i + 1}</span>
                    <p className="mt-0.5 text-sm font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                      {r.role}
                    </p>
                  </div>
                  <div className="sm:col-span-4">
                    <div className="sw-bar-track">
                      <div className="h-full bg-[#2457D6] transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    {r.reason && (
                      <p className="mt-1.5 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                        {r.reason}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-3 sm:text-right">
                    <span className="font-mono text-2xl font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(highlights.length > 0 || gaps.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {highlights.length > 0 && (
            <div>
              <p className="sw-label mb-2 text-swiss-green dark:text-[#4DD09C]">Story Highlights</p>
              <ul className="space-y-2 border-t border-swiss-grid pt-2.5 text-xs leading-relaxed text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
                {highlights.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-swiss-green dark:text-[#4DD09C]">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {gaps.length > 0 && (
            <div>
              <p className="sw-label mb-2 text-swiss-amber dark:text-[#F0AF3A]">Narrative Gaps</p>
              <ul className="space-y-2 border-t border-swiss-grid pt-2.5 text-xs leading-relaxed text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
                {gaps.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-swiss-amber dark:text-[#F0AF3A]">–</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {polish.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Editorial Bullet Polish</p>
          <div className="space-y-2.5">
            {polish.map((rw, i) => (
              <div key={i} className="border border-swiss-grid bg-swiss-tint p-3.5 dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#2457D6]">
                    Edit 0{i + 1} {rw.why ? `· ${rw.why}` : ''}
                  </span>
                  <CopyBtn text={rw.after || ''} id={`gem-${i}`} copiedKey={copiedKey} onCopy={onCopy} />
                </div>
                <p className="text-[11px] leading-relaxed text-swiss-grey line-through decoration-swiss-grey/50 dark:text-swiss-darkGrey">
                  {rw.before}
                </p>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  {rw.after}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.recruiter_verdict && (
        <div className="border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-swiss-grey dark:text-swiss-darkGrey">
            Screening Call Verdict
          </p>
          <p className="mt-1 text-xs font-semibold text-swiss-graphite dark:text-swiss-darkInk">
            {data.recruiter_verdict}
          </p>
        </div>
      )}
    </div>
  );
}

/* 2. GPT-OSS — Staff Hiring Manager Scorecard */
function GptOssView({ data, copiedKey, onCopy }) {
  const rubric = Array.isArray(data.rubric_scores) ? data.rubric_scores : [];
  const questions = Array.isArray(data.interview_questions) ? data.interview_questions : [];
  const greens = Array.isArray(data.green_flags) ? data.green_flags : [];
  const reds = Array.isArray(data.red_flags) ? data.red_flags : [];
  const verdict = String(data.hiring_bar_verdict || '').toUpperCase();
  const verdictTone = verdict.includes('STRONG')
    ? 'border-[#10A37F] bg-[#10A37F]/10 text-[#0B7A5E] dark:text-[#34D399]'
    : verdict.includes('HOLD')
      ? 'border-swiss-red bg-swiss-red/10 text-swiss-red'
      : 'border-swiss-amber bg-swiss-amber/10 text-swiss-amber';

  return (
    <div className="space-y-6">
      {verdict && (
        <div className="flex flex-wrap items-center gap-3">
          <span className={`border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${verdictTone}`}>
            {verdict}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey">
            45-Min Technical Panel Bar
          </span>
        </div>
      )}

      {rubric.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rubric.map((row, i) => {
            const sc = Math.max(0, Math.min(100, Number(row.score ?? 0)));
            return (
              <div key={i} className="border border-swiss-grid p-3.5 dark:border-swiss-darkGrid">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-swiss-graphite dark:text-swiss-darkInk">
                    {row.axis}
                  </span>
                  <span className="font-mono text-lg font-bold tabular-nums text-[#10A37F]">
                    {sc}%
                  </span>
                </div>
                <div className="sw-bar-track mt-2">
                  <div className="h-full bg-[#10A37F] transition-all duration-500" style={{ width: `${sc}%` }} />
                </div>
                {row.note && (
                  <p className="mt-2 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                    {row.note}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {questions.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Simulated Interview Panel Questions</p>
          <div className="divide-y divide-swiss-grid border-y border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
            {questions.map((q, i) => (
              <div key={i} className="py-3.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#10A37F]">
                    Q0{i + 1} · {q.focus || 'Probe'}
                  </span>
                  <CopyBtn text={q.question || ''} id={`gptq-${i}`} copiedKey={copiedKey} onCopy={onCopy} />
                </div>
                <p className="text-xs font-semibold leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  “{q.question}”
                </p>
                {q.what_good_looks_like && (
                  <p className="mt-1.5 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                    <strong className="font-mono text-[9px] uppercase tracking-[0.08em]">Signal:</strong>{' '}
                    {q.what_good_looks_like}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(greens.length > 0 || reds.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="sw-label mb-2 text-[#10A37F]">Green Flags</p>
            <ul className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
              {greens.map((g, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono font-bold text-[#10A37F]">✓</span>
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="sw-label mb-2 text-swiss-red">Red Flags to Probe</p>
            <ul className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
              {reds.map((r, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono font-bold text-swiss-red">!</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/* 3. QWEN 3.8 — Engineering Stack & Architecture Matrix */
function QwenView({ data, copiedKey, onCopy }) {
  const stack = Array.isArray(data.stack_matrix) ? data.stack_matrix : [];
  const signals = Array.isArray(data.architecture_signals) ? data.architecture_signals : [];
  const missing = Array.isArray(data.missing_leverage_skills) ? data.missing_leverage_skills : [];
  const projects = Array.isArray(data.build_next_projects) ? data.build_next_projects : [];
  const rewrites = Array.isArray(data.technical_rewrites) ? data.technical_rewrites : [];

  const tierStyle = (tier = '') => {
    const t = tier.toLowerCase();
    if (t.includes('prod')) return 'border-[#16845B]/40 bg-[#16845B]/10 text-[#16845B] dark:text-[#4DD09C]';
    if (t.includes('proj')) return 'border-[#5B4FE9]/40 bg-[#5B4FE9]/10 text-[#5B4FE9] dark:text-[#A5B4FC]';
    return 'border-swiss-amber/40 bg-swiss-amber/10 text-swiss-amber dark:text-[#F0AF3A]';
  };

  return (
    <div className="space-y-6">
      {stack.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Verified Technical Stack Matrix</p>
          <div className="overflow-x-auto border border-swiss-grid dark:border-swiss-darkGrid">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-swiss-tint font-mono text-[9px] uppercase tracking-[0.12em] text-swiss-grey dark:bg-swiss-darkTint dark:text-swiss-darkGrey">
                <tr>
                  <th className="border-b border-swiss-grid px-3 py-2 dark:border-swiss-darkGrid">Technology</th>
                  <th className="border-b border-swiss-grid px-3 py-2 dark:border-swiss-darkGrid">Depth Tier</th>
                  <th className="border-b border-swiss-grid px-3 py-2 dark:border-swiss-darkGrid">Resume Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-swiss-grid dark:divide-swiss-darkGrid">
                {stack.map((s, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                      {s.skill}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${tierStyle(s.tier)}`}>
                        {s.tier}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-swiss-grey dark:text-swiss-darkGrey">
                      {s.evidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(signals.length > 0 || missing.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="sw-label mb-2 text-[#5B4FE9] dark:text-[#A5B4FC]">Architecture Signals</p>
            <ul className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
              {signals.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-[#5B4FE9] dark:text-[#A5B4FC]">▸</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="sw-label mb-2 text-swiss-red">Missing Leverage Skills</p>
            <div className="flex flex-wrap gap-1.5 border-t border-swiss-grid pt-2.5 dark:border-swiss-darkGrid">
              {missing.map((m, i) => (
                <span
                  key={i}
                  className="border border-swiss-red/35 bg-swiss-red/5 px-2 py-0.5 font-mono text-[10px] text-swiss-graphite dark:text-swiss-darkInk"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {projects.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Build-Next Project Blueprints</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {projects.map((p, i) => (
              <div key={i} className="border border-l-[3px] border-swiss-grid border-l-[#5B4FE9] p-3.5 dark:border-swiss-darkGrid">
                <p className="text-xs font-bold text-swiss-graphite dark:text-swiss-darkInk">{p.title}</p>
                {p.tech && (
                  <p className="mt-1 font-mono text-[10px] text-[#5B4FE9] dark:text-[#A5B4FC]">{p.tech}</p>
                )}
                <p className="mt-1.5 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                  {p.impact_why}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {rewrites.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Engineering-Precision Rewrites</p>
          <div className="space-y-2.5">
            {rewrites.map((rw, i) => (
              <div key={i} className="border border-swiss-grid bg-swiss-tint p-3 dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#5B4FE9] dark:text-[#A5B4FC]">
                    Spec 0{i + 1}
                  </span>
                  <CopyBtn text={rw.after || ''} id={`qwen-${i}`} copiedKey={copiedKey} onCopy={onCopy} />
                </div>
                <p className="text-[11px] text-swiss-grey line-through dark:text-swiss-darkGrey">{rw.before}</p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  {rw.after}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* 4. OPENROUTER — Market Strategy & 30-60-90 Roadmap */
function OpenRouterView({ data, copiedKey, onCopy }) {
  const paths = Array.isArray(data.role_paths) ? data.role_paths : [];
  const roadmap = data.roadmap_30_60_90 || {};
  const d30 = Array.isArray(roadmap.days_30) ? roadmap.days_30 : [];
  const d60 = Array.isArray(roadmap.days_60) ? roadmap.days_60 : [];
  const d90 = Array.isArray(roadmap.days_90) ? roadmap.days_90 : [];

  return (
    <div className="space-y-6">
      {data.market_positioning && (
        <div className="border-l-[3px] border-l-[#0EA5E9] bg-[#0EA5E9]/[0.05] px-4 py-3.5 dark:bg-[#0EA5E9]/[0.1]">
          <p className="mb-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
            Market Positioning Play
          </p>
          <p className="text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
            {data.market_positioning}
          </p>
        </div>
      )}

      {paths.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Strategic Role Tracks</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {paths.map((p, i) => {
              const pct = Math.max(0, Math.min(100, Number(p.match_percent ?? 0)));
              return (
                <div key={i} className="border border-swiss-grid p-3.5 dark:border-swiss-darkGrid">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
                      {p.track || `Track ${i + 1}`}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                      {pct}%
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold leading-snug text-swiss-graphite dark:text-swiss-darkInk">
                    {p.role}
                  </p>
                  <div className="sw-bar-track mt-2">
                    <div className="h-full bg-[#0EA5E9] transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
                    {p.angle}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(d30.length > 0 || d60.length > 0 || d90.length > 0) && (
        <div>
          <p className="sw-label mb-2.5">30 · 60 · 90 Day Execution Roadmap</p>
          <div className="grid grid-cols-1 border-l border-t border-swiss-grid dark:border-swiss-darkGrid md:grid-cols-3">
            {[
              { label: 'Days 01–30', items: d30 },
              { label: 'Days 31–60', items: d60 },
              { label: 'Days 61–90', items: d90 },
            ].map((col, idx) => (
              <div key={idx} className="border-b border-r border-swiss-grid p-3.5 dark:border-swiss-darkGrid">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
                  {col.label}
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-snug text-swiss-graphite dark:text-swiss-darkInk">
                  {col.items.map((item, j) => (
                    <li key={j} className="flex gap-2">
                      <span className="font-mono text-swiss-grey">0{j + 1}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.outreach_hook && (
        <div className="border border-swiss-grid bg-swiss-tint p-3.5 dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
              Cold Outreach Hook
            </span>
            <CopyBtn text={data.outreach_hook} id="or-hook" copiedKey={copiedKey} onCopy={onCopy} label="Copy DM" />
          </div>
          <p className="text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
            {data.outreach_hook}
          </p>
        </div>
      )}
    </div>
  );
}

/* 5. NVIDIA — Forensic Claim Audit & Committee Debate */
function NvidiaView({ data }) {
  const claims = Array.isArray(data.claim_audit) ? data.claim_audit : [];
  const debate = data.committee_debate || {};
  const buzz = Array.isArray(data.buzzword_flags) ? data.buzzword_flags : [];
  const fixes = Array.isArray(data.highest_roi_fixes) ? data.highest_roi_fixes : [];

  const statusTone = (status = '') => {
    const s = String(status).toUpperCase();
    if (s.includes('VERIF')) return 'border-[#76B900]/50 bg-[#76B900]/15 text-[#4E7A00] dark:text-[#9BE119]';
    if (s.includes('UNPROV')) return 'border-swiss-red/40 bg-swiss-red/10 text-swiss-red';
    return 'border-swiss-amber/40 bg-swiss-amber/10 text-swiss-amber dark:text-[#F0AF3A]';
  };

  return (
    <div className="space-y-6">
      {claims.length > 0 && (
        <div>
          <p className="sw-label mb-2.5">Claim-by-Claim Evidence Audit</p>
          <div className="divide-y divide-swiss-grid border border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
            {claims.map((c, i) => (
              <div key={i} className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-5">
                  <p className="text-xs font-medium text-swiss-graphite dark:text-swiss-darkInk">{c.claim}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] ${statusTone(c.status)}`}>
                    {c.status || 'REVIEW'}
                  </span>
                </div>
                <div className="sm:col-span-5">
                  <p className="text-[11px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">{c.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(debate.advocate || debate.skeptic) && (
        <div>
          <p className="sw-label mb-2.5">Simulated Hiring Committee Debate</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {debate.advocate && (
              <div className="border border-l-[3px] border-swiss-grid border-l-[#76B900] p-3.5 dark:border-swiss-darkGrid">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#4E7A00] dark:text-[#9BE119]">
                  Advocate · Case For
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  {debate.advocate}
                </p>
              </div>
            )}
            {debate.skeptic && (
              <div className="border border-l-[3px] border-swiss-grid border-l-swiss-red p-3.5 dark:border-swiss-darkGrid">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-swiss-red">
                  Skeptic · Case Against
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                  {debate.skeptic}
                </p>
              </div>
            )}
          </div>
          {debate.decision && (
            <p className="mt-2.5 border-t border-swiss-grid pt-2.5 text-xs font-semibold text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
              <span className="mr-2 font-mono text-[9px] uppercase tracking-[0.12em] text-swiss-grey">
                Decision:
              </span>
              {debate.decision}
            </p>
          )}
        </div>
      )}

      {(fixes.length > 0 || buzz.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {fixes.length > 0 && (
            <div>
              <p className="sw-label mb-2 text-[#4E7A00] dark:text-[#9BE119]">Highest-ROI Factual Fixes</p>
              <ol className="space-y-1.5 border-t border-swiss-grid pt-2.5 text-xs text-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk">
                {fixes.map((f, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-[#76B900]">0{i + 1}</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {buzz.length > 0 && (
            <div>
              <p className="sw-label mb-2 text-swiss-amber dark:text-[#F0AF3A]">Unbacked Buzzword Flags</p>
              <div className="flex flex-wrap gap-1.5 border-t border-swiss-grid pt-2.5 dark:border-swiss-darkGrid">
                {buzz.map((b, i) => (
                  <span
                    key={i}
                    className="border border-swiss-amber/40 bg-swiss-amber/5 px-2 py-0.5 font-mono text-[10px] text-swiss-graphite dark:text-swiss-darkInk"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AiProviderBar({ resumeText, result, jdText = '', onNotify }) {
  const { signalCompanion } = useMotion();
  const [activeProvider, setActiveProvider] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [outputs, setOutputs] = useState({});
  const [timings, setTimings] = useState({});
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleRunProvider = async (provider, forceRefresh = false) => {
    setActiveProvider(provider.id);
    setError('');
    if (!forceRefresh && outputs[provider.id]) return;

    const start = performance.now();
    setLoadingId(provider.id);
    signalCompanion('ai_insights', `Consulting ${provider.name}…`);
    try {
      const data = await runAiProviderAnalysis({
        providerId: provider.id,
        resumeText,
        result,
        jdText,
      });
      const elapsedSec = ((performance.now() - start) / 1000).toFixed(1);
      if (!mountedRef.current) return;
      setOutputs((prev) => ({ ...prev, [provider.id]: data }));
      setTimings((prev) => ({ ...prev, [provider.id]: elapsedSec }));
      signalCompanion('success', `${provider.name} insight is ready.`, 3500);
      onNotify?.({
        type: 'success',
        message: `${provider.name} · ${provider.lens} ready (${elapsedSec}s).`,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      signalCompanion('error', `${provider.name} needs attention.`, 4000);
      setError(err?.message || `${provider.name} request failed.`);
      onNotify?.({ type: 'error', message: err?.message || `${provider.name} failed.` });
    } finally {
      if (mountedRef.current) setLoadingId(null);
    }
  };

  const handleCopy = async (text, tag) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(tag);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const activeOutput = activeProvider ? outputs[activeProvider] : null;
  const activeMeta = AI_PROVIDERS.find((p) => p.id === activeProvider);
  const activeTime = activeProvider ? timings[activeProvider] : null;

  return (
    <section className="no-print mt-10 border-t border-swiss-grid pt-7 dark:border-swiss-darkGrid">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div className="sw-eyebrow">
          <span className="sw-index">04</span>
          <h4 className="sw-section-title">External AI Insights</h4>
        </div>
        <span className="sw-label">5 Distinct Lenses · Watermarked Model Outputs</span>
      </div>

      {/* Uniform 5-Column Swiss Model Selector with Full-Color Brand Symbols */}
      <div className="grid grid-cols-1 border-l border-t border-swiss-grid dark:border-swiss-darkGrid sm:grid-cols-2 lg:grid-cols-5">
        {AI_PROVIDERS.map((p) => {
          const isLoading = loadingId === p.id;
          const isSelected = activeProvider === p.id;
          const hasCache = Boolean(outputs[p.id]);
          const elapsed = timings[p.id];
          const meta = META_STYLE[p.id] || { color: '#171717', code: 'AI', lensTag: p.lens };

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleRunProvider(p)}
              disabled={Boolean(loadingId)}
              aria-pressed={isSelected}
              className={`group relative flex min-h-[112px] flex-col justify-between border-b border-r border-swiss-grid p-3.5 text-left transition-all duration-150 disabled:opacity-50 dark:border-swiss-darkGrid ${
                isSelected
                  ? 'bg-swiss-tint text-swiss-graphite shadow-[inset_0_0_0_1px_rgba(28,27,25,0.16)] dark:bg-[#232326] dark:text-swiss-darkInk dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]'
                  : 'bg-swiss-white text-swiss-graphite hover:bg-swiss-tint/70 dark:bg-swiss-darkSurface dark:text-swiss-darkInk dark:hover:bg-swiss-darkTint'
              }`}
            >
              {/* Brand Accent Top & Bottom Rule */}
              <span
                className={`absolute bottom-0 left-0 right-0 h-[3px] transition-opacity ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'
                }`}
                style={{ backgroundColor: meta.color }}
              />
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 top-0 h-[1px] opacity-55"
                  style={{ backgroundColor: meta.color }}
                />
              )}

              {/* Top Row: Realistic Full-Color Brand Symbol + Status */}
              <div className="flex w-full items-start justify-between gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center border transition-colors ${
                    isSelected
                      ? 'border-swiss-graphite/20 bg-swiss-white dark:border-white/20 dark:bg-[#171719]'
                      : 'border-swiss-grid bg-swiss-white dark:border-swiss-darkGrid dark:bg-swiss-darkTint'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-swiss-red" />
                  ) : (
                    <ModelSymbol id={p.id} className="h-5 w-5" />
                  )}
                </div>

                <div className="text-right font-mono text-[9px] uppercase tracking-[0.12em]">
                  <p className={isSelected ? 'text-swiss-graphite/75 dark:text-swiss-darkInk/75' : 'opacity-55'}>
                    {meta.code}
                  </p>
                  {isLoading ? (
                    <p className="mt-0.5 font-semibold text-swiss-red">WAIT</p>
                  ) : hasCache ? (
                    <p className="mt-0.5 font-semibold text-swiss-green dark:text-[#4DD09C]">
                      {elapsed ? `${elapsed}s` : 'READY'}
                    </p>
                  ) : (
                    <p className="mt-0.5 opacity-60">RUN</p>
                  )}
                </div>
              </div>

              {/* Bottom Row: Name, Specialty Lens, Provider */}
              <div className="mt-3">
                <p className="text-[13px] font-bold leading-none tracking-tight">{p.name}</p>
                <p
                  className="mt-1 truncate font-mono text-[9px] font-semibold uppercase tracking-[0.08em]"
                  style={{ color: meta.color }}
                >
                  {meta.lensTag}
                </p>
                <p className="mt-0.5 truncate font-mono text-[9px] text-swiss-grey dark:text-swiss-darkGrey">
                  {p.company}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="animate-swiss-enter mt-4 flex flex-wrap items-center justify-between gap-3 border border-swiss-red/35 border-l-[3px] border-l-swiss-red bg-swiss-red/5 px-4 py-3 text-xs">
          <p className="min-w-0 flex-1 break-words text-swiss-graphite dark:text-swiss-darkInk">
            <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-red">
              ERROR
            </span>
            {error}
          </p>
          {activeMeta && (
            <button
              type="button"
              onClick={() => handleRunProvider(activeMeta, true)}
              disabled={Boolean(loadingId)}
              className="sw-btn"
            >
              <RotateCcw className="h-3 w-3" />
              Retry
            </button>
          )}
        </div>
      )}

      {/* Linear Loading State */}
      {loadingId && (
        <div className="mt-4 border border-swiss-grid bg-swiss-tint dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
          <div className="h-[2px] w-full overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid">
            <div
              className="h-full w-1/3 animate-pulse"
              style={{ backgroundColor: META_STYLE[loadingId]?.color || '#E53935' }}
            />
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <ModelSymbol id={loadingId} className="h-5 w-5 shrink-0" />
            <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-grey" />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-swiss-graphite dark:text-swiss-darkInk">
              Running {AI_PROVIDERS.find((p) => p.id === loadingId)?.name} ·{' '}
              {AI_PROVIDERS.find((p) => p.id === loadingId)?.lens}
            </span>
          </div>
        </div>
      )}

      {/* Watermarked Distinct AI Output Report */}
      {activeOutput && !loadingId && activeMeta && (
        <div
          className="animate-swiss-enter relative mt-5 overflow-hidden border border-swiss-grid bg-swiss-white p-5 dark:border-swiss-darkGrid dark:bg-swiss-darkSurface sm:p-6"
          style={{ borderTopWidth: '3px', borderTopColor: activeMeta.accentHex }}
        >
          {/* Subtle Typographic AI Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 top-8 select-none whitespace-nowrap font-black uppercase leading-none tracking-[-0.05em] opacity-[0.04] dark:opacity-[0.055]"
            style={{ fontSize: 'clamp(42px, 8vw, 96px)', color: activeMeta.accentHex }}
          >
            {activeMeta.watermark}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 right-6 select-none opacity-[0.045] dark:opacity-[0.06]"
          >
            <ModelSymbol id={activeMeta.id} className="h-28 w-28" />
          </div>

          <div className="relative z-10">
            {/* Report Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-swiss-grid pb-4 dark:border-swiss-darkGrid">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center border border-swiss-grid bg-swiss-tint dark:border-swiss-darkGrid dark:bg-swiss-darkTint">
                  <ModelSymbol id={activeMeta.id} className="h-5 w-5" />
                </div>
                <div>
                  <h5 className="text-sm font-extrabold uppercase tracking-[0.08em] text-swiss-graphite dark:text-swiss-darkInk">
                    {activeMeta.name}
                    <span
                      className="ml-2 font-mono text-[10px] font-semibold tracking-[0.12em]"
                      style={{ color: activeMeta.accentHex }}
                    >
                      · {activeOutput.lens || activeMeta.lens}
                    </span>
                  </h5>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                    {activeOutput.seniority && <span>{activeOutput.seniority}</span>}
                    {activeTime && <span>· {activeTime}s</span>}
                    <span>· {activeMeta.company}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRunProvider(activeMeta, true)}
                  className="sw-btn"
                >
                  <RotateCcw className="h-3 w-3" />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(JSON.stringify(activeOutput, null, 2), 'all')}
                  className="sw-btn"
                >
                  {copiedKey === 'all' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'all' ? 'Copied' : 'Copy JSON'}
                </button>
              </div>
            </div>

            {activeOutput.headline && (
              <p className="my-5 max-w-3xl text-sm font-semibold leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                {activeOutput.headline}
              </p>
            )}

            {/* Specialized Per-Model View */}
            {activeMeta.id === 'gemini' && (
              <GeminiView data={activeOutput} copiedKey={copiedKey} onCopy={handleCopy} />
            )}
            {activeMeta.id === 'groq' && (
              <GptOssView data={activeOutput} copiedKey={copiedKey} onCopy={handleCopy} />
            )}
            {activeMeta.id === 'qwen' && (
              <QwenView data={activeOutput} copiedKey={copiedKey} onCopy={handleCopy} />
            )}
            {activeMeta.id === 'openrouter' && (
              <OpenRouterView data={activeOutput} copiedKey={copiedKey} onCopy={handleCopy} />
            )}
            {activeMeta.id === 'nvidia' && (
              <NvidiaView data={activeOutput} />
            )}

            {/* Bottom AI Provenance Watermark Stamp */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-swiss-grid pt-3 font-mono text-[9.5px] uppercase tracking-[0.12em] text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
              <span className="inline-flex items-center gap-2">
                <ModelSymbol id={activeMeta.id} className="h-3.5 w-3.5" />
                Watermarked Output · Generated by {activeMeta.name} ({activeMeta.lens})
              </span>
              <span style={{ color: activeMeta.accentHex }}>
                Independent Inference · {activeMeta.company}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
