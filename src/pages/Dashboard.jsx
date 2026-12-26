import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Award,
  BookmarkCheck,
  UploadCloud,
  GitCompareArrows,
  ArrowRight,
  Trash2,
  ScanText,
  Clock,
  Feather,
} from 'lucide-react';
import { formatRelativeTime, getScoreTone, SAMPLE_RESUME, SAMPLE_JD, saveDraft } from '../lib/utils';

export default function Dashboard({ history = [], onDeleteHistory, onNotify }) {
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const totalFiles = history.length;
    const confValues = history
      .map((h) => Number(h.confidence))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avgConf = confValues.length
      ? Math.round(confValues.reduce((a, b) => a + b, 0) / confValues.length)
      : 0;

    const scores = history
      .map((h) => Number(h.matchScore))
      .filter((n) => Number.isFinite(n) && n > 0);
    const bestScore = scores.length ? Math.round(Math.max(...scores)) : 0;
    const savedMatches = history.filter((h) => h.matchResult || h.matchScore !== undefined).length;

    return { totalFiles, avgConf, bestScore, savedMatches };
  }, [history]);

  const recentItems = history.slice(0, 6);

  const handleLoadSample = () => {
    saveDraft({
      sourceText: SAMPLE_RESUME,
      targetText: SAMPLE_JD,
      fileName: 'Arjun_Sharma_QA_Resume.txt',
      confidence: 100,
    });
    onNotify?.({
      type: 'success',
      message: 'Loaded sample resume & JD onto your desk.',
    });
    navigate('/matches', {
      state: {
        sourceText: SAMPLE_RESUME,
        targetText: SAMPLE_JD,
        fileName: 'Arjun_Sharma_QA_Resume.txt',
      },
    });
  };

  const kpis = [
    {
      label: 'Sheets Processed',
      value: stats.totalFiles,
      icon: FileText,
      tone: 'border-terracotta-border bg-terracotta-soft text-terracotta dark:border-[#6E3C2D] dark:bg-[#31211B] dark:text-[#F4B4A0]',
    },
    {
      label: 'Avg OCR Confidence',
      value: stats.avgConf ? `${stats.avgConf}%` : '—',
      icon: Sparkles,
      tone: 'border-sage-border bg-sage-soft text-sage dark:border-[#3E5245] dark:bg-[#232F27] dark:text-[#A4C5AF]',
    },
    {
      label: 'Best Match Score',
      value: stats.bestScore ? `${stats.bestScore}%` : '—',
      icon: Award,
      tone: 'border-highlighter-border bg-highlighter-soft text-highlighter-ink dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter',
    },
    {
      label: 'Archived Matches',
      value: stats.savedMatches,
      icon: BookmarkCheck,
      tone: 'border-paper-line bg-paper-well text-ink-muted dark:border-paper-darkLine dark:bg-paper-darkWell dark:text-ink-darkMuted',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Masthead */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
            Desk Overview
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink dark:text-ink-dark">
            Your Reading &amp; Matching Desk
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Track OCR transcriptions, 7-axis ATSEval evaluations, and recent archived runs.
          </p>
        </div>
        <button type="button" onClick={handleLoadSample} className="btn-secondary text-xs">
          <Sparkles className="h-3.5 w-3.5 text-terracotta" />
          Try Sample Resume &amp; JD
        </button>
      </div>

      {/* Tactile Editorial Hero Sheet */}
      <div className="paper-card paper-fold relative overflow-hidden p-6 sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-highlighter-border bg-highlighter-soft px-3 py-1 text-[11px] font-semibold text-highlighter-ink dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter">
              <Feather className="h-3 w-3" />
              Tesseract.js · PDF.js · ATSEval v3.0.0
            </span>
            <h2 className="mt-3.5 font-serif text-2xl font-bold tracking-tight text-ink dark:text-ink-dark sm:text-3xl">
              Upload &amp; <span className="highlighter-mark">Scan New Sheet</span>
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted dark:text-ink-darkMuted">
              Place any PDF, DOCX, TXT, or image resume onto the studio desk to transcribe ink cleanly, correct typos side-by-side, and score across 7 evidence-grounded axes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/upload" className="btn-primary px-5 py-3 text-sm">
              <UploadCloud className="h-4 w-4" />
              Open OCR Studio
            </Link>
            <Link to="/matches" className="btn-secondary px-5 py-3 text-sm">
              <GitCompareArrows className="h-4 w-4 text-sage" />
              Compare &amp; Match
            </Link>
          </div>
        </div>
      </div>

      {/* Stacked Index KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="paper-card flex items-center gap-4 p-5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-paper-sm ${tone}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted dark:text-ink-darkMuted">
                {label}
              </p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-ink dark:text-ink-dark">
                {value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity Ledger */}
      <div className="paper-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-dashed border-paper-line px-6 py-4 dark:border-paper-darkLine">
          <div>
            <h3 className="font-serif text-lg font-bold text-ink dark:text-ink-dark">
              Recent Activity Ledger
            </h3>
            <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
              Latest OCR transcripts and match slips saved locally in your browser.
            </p>
          </div>
          {history.length > 0 && (
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
            >
              Open Archive
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {recentItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-paper-line bg-paper-well text-ink-soft shadow-debossed dark:border-paper-darkLine dark:bg-paper-darkWell">
              <Clock className="h-5 w-5" />
            </div>
            <p className="mt-3.5 font-serif text-lg font-semibold text-ink dark:text-ink-dark">
              Your desk is clear
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted dark:text-ink-darkMuted">
              Drop a resume or image into OCR Studio, or load the sample resume &amp; job description to explore MatchForge.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <Link to="/upload" className="btn-primary text-xs">
                <ScanText className="h-3.5 w-3.5" />
                Upload First Sheet
              </Link>
              <button type="button" onClick={handleLoadSample} className="btn-secondary text-xs">
                Load Sample
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-dashed divide-paper-line dark:divide-paper-darkLine">
            {recentItems.map((item) => {
              const scoreTone = getScoreTone(item.matchScore);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-paper-well/50 dark:hover:bg-paper-darkWell/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-serif text-[15px] font-semibold text-ink dark:text-ink-dark">
                        {item.fileName || 'Untitled Sheet'}
                      </p>
                      {item.matchScore !== undefined && item.matchScore !== null && (
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${scoreTone.badge}`}
                        >
                          {Math.round(item.matchScore)}%
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
                      {formatRelativeTime(item.createdAt)}
                      {item.confidence ? ` · ${item.confidence}% OCR` : ''}
                      {item.engine ? ` · ${item.engine}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/upload', {
                          state: {
                            text: item.text || '',
                            fileName: item.fileName,
                            confidence: item.confidence,
                            engine: item.engine,
                          },
                        })
                      }
                      className="btn-ghost px-2.5 py-1.5 text-xs"
                    >
                      Open OCR
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/matches', {
                          state: {
                            sourceText: item.text || '',
                            targetText: item.targetText || '',
                            fileName: item.fileName,
                          },
                        })
                      }
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      Re-match
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteHistory?.(item.id);
                        onNotify?.({ type: 'info', message: `Removed "${item.fileName}".` });
                      }}
                      className="btn-ghost px-2 py-1.5 text-crimson hover:bg-crimson-soft"
                      aria-label={`Delete ${item.fileName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
