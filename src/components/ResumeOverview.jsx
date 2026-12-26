import React, { useMemo, useState, useEffect } from 'react';
import {
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Copy,
  Printer,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  Sparkles,
} from 'lucide-react';
import { copyToClipboard } from '../lib/utils';

const SECTION_PATTERNS = [
  { key: 'education', label: 'Education', regex: /^(education|academic|qualifications?)\b/i },
  { key: 'experience', label: 'Experience', regex: /^(experience|work experience|employment|internships?|career history)\b/i },
  { key: 'projects', label: 'Projects', regex: /^(projects?|selected projects?|key projects?|technical projects?)\b/i },
  { key: 'skills', label: 'Technical Skills', regex: /^(technical skills?|skills?|core competencies|technologies|tools|stack)\b/i },
  { key: 'achievements', label: 'Achievements & OSS', regex: /^(achievements?|awards?|honors?|certifications?|open source|achievements?\s*&\s*open source|publications?)\b/i },
  { key: 'summary', label: 'Profile / Summary', regex: /^(summary|profile|objective|about|professional summary)\b/i },
];

function parseResumeSections(text = '') {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const sections = [];
  let current = { key: 'header', label: 'Candidate Header & Intro', lines: [] };

  for (const line of lines) {
    const cleanHeading = line.replace(/[:|—–\-]+$/, '').trim();
    const isShortHeading = cleanHeading.length <= 42 && !cleanHeading.startsWith('•') && !cleanHeading.startsWith('-');
    const matched = isShortHeading
      ? SECTION_PATTERNS.find((p) => p.regex.test(cleanHeading))
      : null;

    if (matched) {
      if (current.lines.length > 0) sections.push(current);
      // Merge duplicate headings if seen twice
      const existing = sections.find((s) => s.key === matched.key);
      if (existing) {
        current = existing;
      } else {
        current = { key: matched.key, label: matched.label, lines: [] };
      }
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length > 0 && !sections.includes(current)) {
    sections.push(current);
  }
  return sections;
}

function hasMetric(line = '') {
  return /\b\d+(\.\d+)?\s*(%|x|ms|s|sec|min|hr|hrs|hours|k|m|b|\+|\/10|events|users|teams|prs|pull requests|requests|rps)\b/i.test(
    line
  );
}

function ContactIcon({ type }) {
  const k = String(type || '').toLowerCase();
  if (k.includes('mail')) return <Mail className="h-3 w-3" />;
  if (k.includes('phone') || k.includes('tel')) return <Phone className="h-3 w-3" />;
  if (k.includes('loc') || k.includes('city')) return <MapPin className="h-3 w-3" />;
  return <Globe className="h-3 w-3" />;
}

const REVIEW_STATES = ['pending', 'verified', 'needs_edit'];
const REVIEW_META = {
  pending: {
    label: 'Unreviewed',
    pill: 'border-swiss-grid text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey',
  },
  verified: {
    label: 'Verified',
    pill: 'border-swiss-green/45 bg-swiss-green/10 text-swiss-green dark:text-[#4DD09C]',
  },
  needs_edit: {
    label: 'Needs Edit',
    pill: 'border-swiss-amber/50 bg-swiss-amber/10 text-swiss-amber dark:text-[#F0AF3A]',
  },
};

export default function ResumeOverview({
  fileName,
  extractedText,
  result,
  onJumpToAnalytics,
  onJumpToOcr,
  onNotify,
}) {
  const raw = result?.raw || {};
  const contactDetected = raw.contact_findings?.detected;
  const contactEntries = useMemo(() => {
    if (!contactDetected) return [];
    if (Array.isArray(contactDetected)) {
      return contactDetected.map((c) => ['info', String(c)]);
    }
    if (typeof contactDetected === 'object') {
      return Object.entries(contactDetected).filter(([, v]) => Boolean(v));
    }
    return [];
  }, [contactDetected]);

  const sections = useMemo(() => parseResumeSections(extractedText), [extractedText]);
  const storageKey = useMemo(
    () => `mf_review_${String(fileName || 'doc').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48)}`,
    [fileName]
  );

  const [reviewMap, setReviewMap] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [notesMap, setNotesMap] = useState(() => {
    try {
      const saved = localStorage.getItem(`${storageKey}_notes`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [openSections, setOpenSections] = useState(() =>
    sections.reduce((acc, s, idx) => {
      acc[s.key] = idx < 4;
      return acc;
    }, {})
  );
  const [activeJump, setActiveJump] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(reviewMap));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, reviewMap]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKey}_notes`, JSON.stringify(notesMap));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, notesMap]);

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const cycleReviewStatus = (key) => {
    setReviewMap((prev) => {
      const cur = prev[key] || 'pending';
      const next = REVIEW_STATES[(REVIEW_STATES.indexOf(cur) + 1) % REVIEW_STATES.length];
      return { ...prev, [key]: next };
    });
  };

  const setReviewStatus = (key, status) => {
    setReviewMap((prev) => ({ ...prev, [key]: status }));
  };

  const markAllVerified = () => {
    const next = {};
    for (const s of sections) next[s.key] = 'verified';
    setReviewMap(next);
    onNotify?.({ type: 'success', message: 'All resume sections marked verified.' });
  };

  const jumpToSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: true }));
    setActiveJump(key);
    setTimeout(() => {
      const el = document.getElementById(`mf-overview-sec-${key}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const verifiedCount = sections.filter((s) => reviewMap[s.key] === 'verified').length;
  const editCount = sections.filter((s) => reviewMap[s.key] === 'needs_edit').length;
  const reviewedCount = verifiedCount + editCount;
  const progressPct = sections.length ? Math.round((reviewedCount / sections.length) * 100) : 0;

  const wordCount = useMemo(
    () => String(extractedText || '').trim().split(/\s+/).filter(Boolean).length,
    [extractedText]
  );
  const bulletCount = useMemo(
    () =>
      String(extractedText || '')
        .split(/\r?\n/)
        .filter((l) => /^\s*[•\-*▸▪]/.test(l)).length,
    [extractedText]
  );
  const metricBulletCount = useMemo(
    () =>
      String(extractedText || '')
        .split(/\r?\n/)
        .filter((l) => /^\s*[•\-*▸▪]/.test(l) && hasMetric(l)).length,
    [extractedText]
  );

  const entities = raw.extracted_entities || {};
  const entitySkills = Array.isArray(entities.skills) ? entities.skills : [];
  const primaryTitle = sections[0]?.lines?.[0] || fileName || 'Resume Document';

  const handleCopyReviewSummary = async () => {
    const lines = [
      `MatchForge Resume Review — ${fileName || 'Document'}`,
      `Sections Reviewed: ${reviewedCount}/${sections.length} (${verifiedCount} Verified, ${editCount} Needs Edit)`,
      ...sections.map((s) => {
        const st = REVIEW_META[reviewMap[s.key] || 'pending'].label;
        const note = notesMap[s.key] ? ` — Note: ${notesMap[s.key]}` : '';
        return `• ${s.label}: ${st}${note}`;
      }),
    ];
    const ok = await copyToClipboard(lines.join('\n'));
    onNotify?.({
      type: ok ? 'success' : 'error',
      message: ok ? 'Review checklist copied.' : 'Copy failed.',
    });
  };

  return (
    <section className="mt-7 space-y-6">
      {/* Header & Interactive Review Progress */}
      <div className="grid grid-cols-1 gap-6 border-b border-swiss-grid pb-6 dark:border-swiss-darkGrid lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <div className="sw-eyebrow mb-2">
            <span className="sw-index">OV</span>
            <h4 className="sw-section-title">Interactive Resume Overview</h4>
          </div>
          <p className="text-xl font-extrabold tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
            {primaryTitle}
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-swiss-grey dark:text-swiss-darkGrey">
            {fileName || 'Uploaded Document'} · {wordCount} words · {bulletCount} bullets ({metricBulletCount} quantified)
          </p>

          {/* Clickable Contact Chips */}
          {contactEntries.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {contactEntries.map(([k, v]) => {
                const textVal = typeof v === 'string' ? v : JSON.stringify(v);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(textVal);
                      onNotify?.({
                        type: ok ? 'success' : 'info',
                        message: ok ? `Copied ${k}: ${textVal}` : textVal,
                      });
                    }}
                    title="Click to copy"
                    className="inline-flex items-center gap-1.5 border border-swiss-grid bg-swiss-tint px-2.5 py-1 font-mono text-[10px] text-swiss-graphite transition-colors hover:border-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkTint dark:text-swiss-darkInk dark:hover:border-swiss-darkInk"
                  >
                    <ContactIcon type={k} />
                    <span className="max-w-[200px] truncate">{textVal}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Review Progress Box */}
        <div className="border border-swiss-grid bg-swiss-tint p-4 dark:border-swiss-darkGrid dark:bg-swiss-darkTint lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="sw-label">Review Progress</span>
            <span className="font-mono text-lg font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
              {reviewedCount}/{sections.length}
              <span className="ml-1.5 text-[10px] font-medium text-swiss-grey">({progressPct}%)</span>
            </span>
          </div>
          <div className="sw-bar-track mt-2">
            <div
              className="h-full bg-swiss-green transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <div className="flex items-center gap-3">
              <span className="text-swiss-green dark:text-[#4DD09C]">✓ {verifiedCount} Verified</span>
              <span className="text-swiss-amber dark:text-[#F0AF3A]">! {editCount} Needs Edit</span>
            </div>
            <button
              type="button"
              onClick={markAllVerified}
              className="border border-swiss-grid px-2 py-0.5 text-[9px] uppercase tracking-[0.1em] text-swiss-graphite transition-colors hover:border-swiss-graphite dark:border-swiss-darkGrid dark:text-swiss-darkInk dark:hover:border-white"
            >
              Verify All
            </button>
          </div>
        </div>
      </div>

      {/* Clickable Section Jump Strip */}
      {sections.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="sw-label mr-1">Jump to:</span>
          {sections.map((sec) => {
            const st = reviewMap[sec.key] || 'pending';
            const isActive = activeJump === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => jumpToSection(sec.key)}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  isActive
                    ? 'border-swiss-graphite bg-swiss-graphite text-white dark:border-swiss-darkInk dark:bg-swiss-darkInk dark:text-swiss-darkCanvas'
                    : st === 'verified'
                      ? 'border-swiss-green/40 bg-swiss-green/5 text-swiss-green dark:text-[#4DD09C]'
                      : st === 'needs_edit'
                        ? 'border-swiss-amber/45 bg-swiss-amber/5 text-swiss-amber dark:text-[#F0AF3A]'
                        : 'border-swiss-grid bg-swiss-white text-swiss-graphite hover:border-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk'
                }`}
              >
                {st === 'verified' && <Check className="h-2.5 w-2.5" />}
                {st === 'needs_edit' && <AlertTriangle className="h-2.5 w-2.5" />}
                {sec.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Detected Skills Quick Bar */}
      {entitySkills.length > 0 && (
        <div className="border-l-[3px] border-l-swiss-cobalt bg-swiss-cobalt/[0.04] px-4 py-3 dark:bg-swiss-cobalt/[0.08]">
          <p className="mb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-swiss-cobalt">
            Parsed Core Skills ({entitySkills.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {entitySkills.slice(0, 24).map((skill, idx) => (
              <span
                key={idx}
                className="border border-swiss-grid bg-swiss-white px-2 py-0.5 font-mono text-[10px] text-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk"
              >
                {typeof skill === 'string' ? skill : skill?.name || JSON.stringify(skill)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Clickable Reviewable Section Cards */}
      {sections.length === 0 ? (
        <div className="border border-swiss-grid p-6 text-center text-xs text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
          No resume text extracted yet. Upload a PDF, DOCX, or image to review it here.
        </div>
      ) : (
        <div className="divide-y divide-swiss-grid border border-swiss-grid dark:divide-swiss-darkGrid dark:border-swiss-darkGrid">
          {sections.map((sec, idx) => {
            const isOpen = Boolean(openSections[sec.key]);
            const status = reviewMap[sec.key] || 'pending';
            const meta = REVIEW_META[status];
            const sectionMetrics = sec.lines.filter((l) => hasMetric(l)).length;
            const note = notesMap[sec.key] || '';

            return (
              <div
                key={sec.key}
                id={`mf-overview-sec-${sec.key}`}
                className={`bg-swiss-white transition-colors dark:bg-swiss-darkSurface ${
                  activeJump === sec.key ? 'ring-1 ring-inset ring-swiss-red' : ''
                }`}
              >
                {/* Clickable Accordion Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.key)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    aria-expanded={isOpen}
                  >
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-swiss-grey" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-swiss-grey" />
                    )}
                    <span className="font-mono text-[10px] font-bold text-swiss-red">
                      0{idx + 1}
                    </span>
                    <span className="truncate text-sm font-bold tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
                      {sec.label}
                    </span>
                    <span className="hidden font-mono text-[10px] text-swiss-grey sm:inline">
                      {sec.lines.length} lines
                      {sectionMetrics > 0 ? ` · ${sectionMetrics} metrics` : ''}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleReviewStatus(sec.key)}
                      className={`border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] transition-colors ${meta.pill}`}
                      title="Click to cycle review status"
                    >
                      {meta.label}
                    </button>
                  </div>
                </div>

                {/* Expanded Review Content */}
                {isOpen && (
                  <div className="border-t border-swiss-grid bg-swiss-tint/60 px-4 py-4 dark:border-swiss-darkGrid dark:bg-swiss-darkTint/60 sm:px-6">
                    <ul className="space-y-2 text-xs leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                      {sec.lines.map((line, i) => {
                        const isBullet = /^[•\-*▸▪]/.test(line);
                        const metricHit = hasMetric(line);
                        return (
                          <li
                            key={i}
                            className={`flex items-start justify-between gap-3 ${
                              isBullet ? 'pl-2' : 'font-medium'
                            }`}
                          >
                            <span className="min-w-0 flex-1 break-words">{line}</span>
                            {isBullet && metricHit && (
                              <span className="shrink-0 border border-swiss-green/35 bg-swiss-green/10 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.08em] text-swiss-green dark:text-[#4DD09C]">
                                Quantified
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {/* Reviewer Controls & Note */}
                    <div className="mt-4 flex flex-col gap-3 border-t border-swiss-grid pt-3.5 dark:border-swiss-darkGrid sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) =>
                          setNotesMap((prev) => ({ ...prev, [sec.key]: e.target.value }))
                        }
                        placeholder={`Add review note for ${sec.label}...`}
                        className="min-w-0 flex-1 border border-swiss-grid bg-swiss-white px-3 py-1.5 text-xs text-swiss-graphite outline-none focus:border-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk dark:focus:border-swiss-darkInk"
                      />
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReviewStatus(sec.key, 'verified')}
                          className={`border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] transition-colors ${
                            status === 'verified'
                              ? 'border-swiss-green bg-swiss-green text-white'
                              : 'border-swiss-grid bg-swiss-white text-swiss-graphite hover:border-swiss-green hover:text-swiss-green dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk'
                          }`}
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewStatus(sec.key, 'needs_edit')}
                          className={`border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] transition-colors ${
                            status === 'needs_edit'
                              ? 'border-swiss-amber bg-swiss-amber text-white'
                              : 'border-swiss-grid bg-swiss-white text-swiss-graphite hover:border-swiss-amber hover:text-swiss-amber dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk'
                          }`}
                        >
                          Flag Edit
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Action Footer */}
      <div className="no-print flex flex-wrap items-center gap-2 pt-1">
        <button type="button" onClick={handleCopyReviewSummary} className="sw-btn-primary">
          <Copy className="h-3 w-3" />
          Copy Review Checklist
        </button>
        <button type="button" onClick={() => window.print()} className="sw-btn">
          <Printer className="h-3 w-3" />
          Print Overview
        </button>
        {onJumpToAnalytics && (
          <button type="button" onClick={onJumpToAnalytics} className="sw-btn">
            <Sparkles className="h-3 w-3" />
            View Full Analytics
          </button>
        )}
        {onJumpToOcr && (
          <button type="button" onClick={onJumpToOcr} className="sw-btn">
            <FileText className="h-3 w-3" />
            Raw OCR Text
          </button>
        )}
      </div>
    </section>
  );
}
