import React, { useState, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileJson,
  Trash2,
  RefreshCw,
  ArrowRight,
  FileText,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { renderPdfPage, getPdfDocument } from '../lib/ocr';
import { countWordsAndChars, getFileCategory } from '../lib/utils';

export default function OcrViewer({
  file,
  previewUrl,
  text,
  onTextChange,
  confidence,
  engine,
  isProcessing,
  progress = 0,
  statusText = '',
  onRerun,
  onCopy,
  onDownloadTxt,
  onDownloadJson,
  onClear,
  onSendToMatch,
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pdfPageImg, setPdfPageImg] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);

  const category = file ? getFileCategory(file) : null;
  const stats = countWordsAndChars(text);

  useEffect(() => {
    let cancelled = false;
    setZoom(1);
    setRotation(0);
    setPageNum(1);
    setPdfPageImg('');
    setPdfDoc(null);
    setTotalPages(1);

    if (file && category === 'pdf') {
      setPdfLoading(true);
      getPdfDocument(file)
        .then((doc) => {
          if (cancelled) return;
          setPdfDoc(doc);
          setTotalPages(doc.numPages);
        })
        .catch(() => {
          if (!cancelled) setPdfDoc(null);
        })
        .finally(() => {
          if (!cancelled) setPdfLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [file, category]);

  useEffect(() => {
    let cancelled = false;
    if (!pdfDoc) return undefined;

    setPdfLoading(true);
    renderPdfPage(pdfDoc, pageNum, 1.5)
      .then((res) => {
        if (!cancelled) setPdfPageImg(res.dataUrl);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum]);

  const activeImageSrc = category === 'pdf' ? pdfPageImg : category === 'image' ? previewUrl : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Left Sheet: Original Document Preview */}
      <div className="paper-card paper-fold flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-line px-5 py-3.5 dark:border-paper-darkLine">
          <div className="min-w-0 pr-4">
            <h3 className="font-serif text-base font-semibold text-ink dark:text-ink-dark">
              Original Sheet
            </h3>
            <p className="truncate text-xs text-ink-muted dark:text-ink-darkMuted">
              {file ? file.name : 'No document placed yet'}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {category === 'pdf' && totalPages > 1 && (
              <div className="mr-1 flex items-center gap-1 rounded-full border border-paper-line bg-paper-well px-2 py-0.5 shadow-debossed dark:border-paper-darkLine dark:bg-paper-darkWell">
                <button
                  type="button"
                  disabled={pageNum <= 1}
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                  className="rounded p-0.5 text-ink-muted hover:text-ink disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[11px] font-medium text-ink dark:text-ink-dark">
                  {pageNum}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={pageNum >= totalPages}
                  onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
                  className="rounded p-0.5 text-ink-muted hover:text-ink disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              className="btn-ghost p-1.5"
              title="Zoom out"
              disabled={!activeImageSrc}
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] text-ink-muted">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              className="btn-ghost p-1.5"
              title="Zoom in"
              disabled={!activeImageSrc}
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="btn-ghost p-1.5"
              title="Rotate 90°"
              disabled={!activeImageSrc}
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setRotation(0);
              }}
              className="btn-ghost p-1.5"
              title="Reset view"
              disabled={!activeImageSrc}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Recessed Inspection Table */}
        <div className="relative flex min-h-[420px] flex-1 items-center justify-center overflow-auto bg-paper-well/80 p-5 shadow-debossed dark:bg-paper-darkWell/80">
          {!file ? (
            <div className="flex flex-col items-center gap-2 text-center text-ink-soft">
              <FileText className="h-10 w-10 opacity-50" />
              <p className="font-serif text-base font-medium text-ink dark:text-ink-dark">
                Waiting for a document
              </p>
              <p className="max-w-xs text-xs text-ink-muted dark:text-ink-darkMuted">
                PDF pages and scanned images rest here with zoom, rotate, and page controls.
              </p>
            </div>
          ) : pdfLoading ? (
            <div className="flex flex-col items-center gap-3 text-ink-muted">
              <Loader2 className="h-7 w-7 animate-spin text-terracotta" />
              <p className="text-xs font-medium">Rendering page {pageNum}...</p>
            </div>
          ) : activeImageSrc ? (
            <div className="flex min-h-full min-w-full items-center justify-center">
              <img
                src={activeImageSrc}
                alt={file.name}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                }}
                className="max-h-[520px] max-w-full rounded-md border border-paper-line/80 bg-white shadow-paper-lifted transition-transform duration-150"
              />
            </div>
          ) : (
            <div className="paper-card w-full max-w-lg p-5 text-left">
              <div className="mb-3 flex items-center gap-2 border-b border-dashed border-paper-line pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:border-paper-darkLine">
                <FileText className="h-3.5 w-3.5 text-terracotta" />
                {category === 'docx' ? 'DOCX Manuscript' : 'Plain Text Sheet'}
              </div>
              <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink dark:text-ink-dark">
                {text
                  ? text.slice(0, 1200) + (text.length > 1200 ? '\n…' : '')
                  : 'Extracting text preview...'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Sheet: Debossed Writing Pad OCR Editor */}
      <div className="paper-card paper-fold flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-line px-5 py-3.5 dark:border-paper-darkLine">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink dark:text-ink-dark">
              Extracted Transcript
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
              <span>{stats.words} words</span>
              <span>·</span>
              <span>{stats.chars} chars</span>
              {engine && (
                <>
                  <span>·</span>
                  <span className="rounded bg-paper-well px-1.5 py-0.5 text-[10px] font-medium dark:bg-paper-darkWell">
                    {engine}
                  </span>
                </>
              )}
            </div>
          </div>

          {confidence !== null && confidence !== undefined && (
            <span
              className={`mr-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                confidence >= 85
                  ? 'border-sage-border bg-sage-soft text-[#3F5748] dark:border-[#3E5245] dark:bg-[#232F27] dark:text-[#A4C5AF]'
                  : confidence >= 65
                    ? 'border-highlighter-border bg-highlighter-soft text-highlighter-ink dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter'
                    : 'border-crimson-border bg-crimson-soft text-[#8F342E] dark:border-[#6B3B36] dark:bg-[#33211F] dark:text-[#EBA8A2]'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {confidence}% confidence
            </span>
          )}
        </div>

        {/* Live Progress Strip */}
        {isProcessing && (
          <div className="border-b border-dashed border-paper-line bg-terracotta-soft/60 px-5 py-3 dark:border-paper-darkLine dark:bg-[#31211B]/50">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#7A311B] dark:text-[#F4BFA9]">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" />
                {statusText || 'Extracting text...'}
              </span>
              <span className="font-mono">{Math.round(progress)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-paper-well shadow-debossed dark:bg-paper-darkWell">
              <div
                className="h-full rounded-full bg-terracotta transition-all duration-200"
                style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
              />
            </div>
          </div>
        )}

        {/* Recessed Text Pad */}
        <div className="flex-1 p-4">
          <textarea
            value={text}
            onChange={(e) => onTextChange?.(e.target.value)}
            placeholder="Extracted ink will appear on this slip. Edit freely to fix OCR typos before running MatchForge analysis..."
            className="paper-input h-full min-h-[340px] resize-none font-mono text-xs leading-relaxed"
          />
        </div>

        {/* Stationery Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-paper-line bg-paper-bg/60 px-4 py-3 dark:border-paper-darkLine dark:bg-paper-darkBg/40">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onRerun}
              disabled={!file || isProcessing}
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
              Re-run
            </button>
            <button
              type="button"
              onClick={onCopy}
              disabled={!text}
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
            <button
              type="button"
              onClick={onDownloadTxt}
              disabled={!text}
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              .TXT
            </button>
            <button
              type="button"
              onClick={onDownloadJson}
              disabled={!text}
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              <FileJson className="h-3.5 w-3.5" />
              .JSON
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={!text && !file}
              className="btn-ghost px-2.5 py-1.5 text-xs text-crimson hover:bg-crimson-soft hover:text-[#8F342E]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>

          <button
            type="button"
            onClick={onSendToMatch}
            disabled={!text.trim()}
            className="btn-primary py-2 text-xs"
          >
            Run MatchForge
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
