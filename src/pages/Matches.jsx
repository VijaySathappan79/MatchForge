import React, { useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  Printer,
  FileJson,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Columns2,
} from 'lucide-react';
import MatchCard from '../components/MatchCard';
import { runMatch, extractOcr } from '../lib/api';
import {
  downloadJson,
  getDraft,
  getScoreTone,
  SAMPLE_JD,
  SAMPLE_RESUME,
  validateFile,
} from '../lib/utils';

export default function Matches({ settings, onSaveHistory, onNotify }) {
  const location = useLocation();
  const draft = getDraft();

  const [sourceText, setSourceText] = useState(
    location.state?.sourceText || draft?.sourceText || ''
  );
  const [targetText, setTargetText] = useState(
    location.state?.targetText || draft?.targetText || ''
  );
  const [targetRole, setTargetRole] = useState('');
  const [fileName, setFileName] = useState(
    location.state?.fileName || draft?.fileName || 'Resume Slip'
  );
  const [loading, setLoading] = useState(false);
  const [uploadingRef, setUploadingRef] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [showDiff, setShowDiff] = useState(false);

  const refInputRef = useRef(null);

  const handleForgeMatch = async () => {
    if (!sourceText.trim()) {
      setError('Please provide resume or source document text before running MatchForge.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await runMatch(sourceText, targetText, {
        targetRole: targetRole.trim() || null,
        locale: settings?.locale || 'en',
        region: settings?.region || 'IN',
        topNRecommendations: settings?.topNRecommendations ?? 10,
      });
      setResult(res);

      onSaveHistory?.({
        fileName: targetRole.trim() ? `${fileName} → ${targetRole.trim()}` : fileName,
        fileType: 'match',
        text: sourceText,
        targetText,
        matchScore: res.overallScore,
        mode: res.mode,
        engine: res.source,
        status: 'Done',
        kind: 'match',
        matchResult: {
          overallScore: res.overallScore,
          projectedScore: res.projectedScore,
          mode: res.mode,
          matched: res.matched,
          partial: res.partial,
          missing: res.missing,
        },
      });

      if (res.fallbackUsed) {
        onNotify?.({
          type: 'warning',
          title: 'Local fallback analysis used',
          message: 'ATSEval API was unreachable; computed deterministic local keyword-overlap score.',
        });
      } else {
        onNotify?.({
          type: 'success',
          title: 'MatchForge evaluation complete',
          message: `Score: ${Math.round(res.overallScore ?? 0)}% (${res.mode === 'job_description' ? 'JD Mode' : 'Resume-Only Mode'}).`,
        });
      }
    } catch (err) {
      setError(err?.message || 'Match analysis failed.');
      onNotify?.({ type: 'error', message: err?.message || 'Match analysis failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRefUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const valid = validateFile(file);
    if (!valid.valid) {
      onNotify?.({ type: 'error', message: valid.error });
      return;
    }
    setUploadingRef(true);
    try {
      const ocr = await extractOcr(file, {
        engine: settings?.ocrEngine,
        language: settings?.ocrLanguage,
      });
      setTargetText(ocr.text);
      onNotify?.({
        type: 'success',
        message: `Loaded target criteria from ${file.name}.`,
      });
    } catch (err) {
      onNotify?.({ type: 'error', message: err?.message || 'Failed to extract target file.' });
    } finally {
      setUploadingRef(false);
    }
  };

  const handleExportReport = () => {
    if (!result) return;
    downloadJson(
      {
        generatedAt: new Date().toISOString(),
        sourceDocument: fileName,
        targetRole: targetRole || result.inferredRole,
        analysisSource: result.source,
        requestId: result.requestId || null,
        summary: {
          mode: result.mode,
          overallScore: result.overallScore,
          projectedScore: result.projectedScore,
          jdMatchScore: result.jdMatchScore,
          semanticSimilarity: result.semanticSimilarity,
        },
        matched: result.matched,
        partial: result.partial,
        missing: result.missing,
        breakdown: result.breakdown,
        recommendations: result.recommendations,
      },
      `matchforge-report-${Date.now()}.json`
    );
    onNotify?.({ type: 'success', message: 'MatchForge JSON report exported.' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage">
            Evaluation Pad
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink dark:text-ink-dark">
            Matching Workspace
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Compare extracted resume slips against job descriptions using ATSEval 7-axis scoring.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSourceText(SAMPLE_RESUME);
              setTargetText(SAMPLE_JD);
              setTargetRole('QA Automation Engineer');
              setFileName('Arjun_Sharma_QA_Resume.txt');
              onNotify?.({ type: 'info', message: 'Loaded sample resume & JD pair.' });
            }}
            className="btn-secondary text-xs"
          >
            Load Sample Pair
          </button>
          {result && (
            <>
              <button type="button" onClick={handleExportReport} className="btn-secondary text-xs">
                <FileJson className="h-3.5 w-3.5" />
                Export .JSON
              </button>
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer className="h-3.5 w-3.5" />
                Print Sheet
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dual Writing Pads */}
      <div className="no-print grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="paper-card paper-fold flex flex-col p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-line pb-3 dark:border-paper-darkLine">
            <div className="pr-3">
              <h2 className="font-serif text-base font-bold text-ink dark:text-ink-dark">
                Source Resume Slip
              </h2>
              <p className="text-xs text-ink-muted dark:text-ink-darkMuted">{fileName}</p>
            </div>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target role (optional)"
              className="paper-input w-44 py-1.5 text-xs"
            />
          </div>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Paste resume or OCR-extracted text onto this slip..."
            className="paper-input min-h-[210px] flex-1 resize-y font-mono text-xs leading-relaxed"
          />
        </div>

        <div className="paper-card paper-fold flex flex-col p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-line pb-3 dark:border-paper-darkLine">
            <div>
              <h2 className="font-serif text-base font-bold text-ink dark:text-ink-dark">
                Target Brief / Criteria
              </h2>
              <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                Optional — leave blank for Resume-Only evaluation
              </p>
            </div>
            <div className="mr-2">
              <input
                ref={refInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx"
                onChange={handleRefUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingRef}
                onClick={() => refInputRef.current?.click()}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {uploadingRef ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Attach JD
              </button>
            </div>
          </div>
          <textarea
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            placeholder="Paste target job description, skill checklist, or rubric criteria..."
            className="paper-input min-h-[210px] flex-1 resize-y font-mono text-xs leading-relaxed"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-crimson-border bg-crimson-soft px-4 py-3 text-xs font-medium text-[#8F342E] dark:border-[#6B3B36] dark:bg-[#33211F] dark:text-[#EBA8A2]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stationery Writing-Pad Action Bar */}
      <div className="no-print paper-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
          Dispatches strict schema to{' '}
          <code className="rounded bg-paper-well px-1.5 py-0.5 font-mono text-[11px] text-ink dark:bg-paper-darkWell dark:text-ink-dark">
            POST /api/v1/ats/analyze
          </code>{' '}
          with automatic local fallback.
        </p>
        <button
          type="button"
          onClick={handleForgeMatch}
          disabled={loading}
          className="btn-primary px-6 py-2.5 text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Forging Match...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Forge Match
            </>
          )}
        </button>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="paper-card space-y-4 p-6">
          <div className="skeleton h-6 w-52" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="skeleton h-32" />
            <div className="skeleton h-32 md:col-span-2" />
          </div>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="space-y-5">
          {result.fallbackUsed && (
            <div className="flex items-start gap-2.5 rounded-xl border border-highlighter-border bg-highlighter-soft px-4 py-3 text-xs text-highlighter-ink dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Offline / Fallback Mode Active</p>
                <p className="mt-0.5 opacity-90">
                  {result.fallbackReason || 'Used deterministic local keyword matching.'}
                </p>
              </div>
            </div>
          )}

          <MatchCard
            result={result}
            title={targetRole ? `Match vs. ${targetRole}` : 'MatchForge Evaluation'}
            subtitle={`Provider: ${result.provider}${result.requestId ? ` · Req: ${result.requestId}` : ''}${result.processTimeMs ? ` · ${result.processTimeMs}ms` : ''}`}
          />

          {/* 7-Axis Breakdown */}
          <div className="paper-card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-line pb-3 dark:border-paper-darkLine">
              <div>
                <h3 className="font-serif text-lg font-bold text-ink dark:text-ink-dark">
                  7-Axis Score Ledger
                </h3>
                <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                  Deterministic rubric scores rescaled automatically when an axis is not scored.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDiff((d) => !d)}
                className="no-print btn-secondary px-3 py-1.5 text-xs"
              >
                <Columns2 className="h-3.5 w-3.5" />
                {showDiff ? 'Hide Side-by-Side' : 'Side-by-Side Diff'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {result.breakdown.map((axis) => {
                const isNotScored = axis.score === null || axis.score === undefined;
                const tone = getScoreTone(axis.score);
                return (
                  <div
                    key={axis.key}
                    className="rounded-xl border border-paper-line/80 bg-paper-well/60 p-3.5 shadow-debossed dark:border-paper-darkLine dark:bg-paper-darkWell/60"
                  >
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <span className="text-ink dark:text-ink-dark">{axis.label}</span>
                      <span className={`font-mono ${tone.text}`}>
                        {isNotScored ? 'not scored' : `${Math.round(axis.score)}%`}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper-line/70 dark:bg-paper-darkLine">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                        style={{
                          width: isNotScored ? '0%' : `${Math.min(100, Math.max(0, axis.score))}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recommendations Note Card */}
          {result.recommendations?.length > 0 && (
            <div className="paper-card paper-fold p-6">
              <h3 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-ink dark:text-ink-dark">
                <Lightbulb className="h-4.5 w-4.5 text-[#C5A124]" />
                Editorial Recommendations
              </h3>
              <ul className="space-y-2.5">
                {result.recommendations.map((rec, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl border border-dashed border-paper-line bg-paper-bg/70 px-4 py-3 text-xs leading-relaxed text-ink dark:border-paper-darkLine dark:bg-paper-darkWell/50 dark:text-ink-dark"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showDiff && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="paper-card overflow-hidden">
                <div className="border-b border-dashed border-paper-line px-4 py-2.5 font-serif text-sm font-semibold text-ink dark:border-paper-darkLine dark:text-ink-dark">
                  Source Resume Slip
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap p-4 font-mono text-[11px] leading-relaxed text-ink dark:text-ink-dark">
                  {sourceText}
                </pre>
              </div>
              <div className="paper-card overflow-hidden">
                <div className="border-b border-dashed border-paper-line px-4 py-2.5 font-serif text-sm font-semibold text-ink dark:border-paper-darkLine dark:text-ink-dark">
                  Target Brief
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap p-4 font-mono text-[11px] leading-relaxed text-ink dark:text-ink-dark">
                  {targetText || 'No job description supplied (Resume-Only Mode).'}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
