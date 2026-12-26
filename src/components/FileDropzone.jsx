import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  UploadCloud,
  FileText,
  FileImage,
  FileType,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Clock,
  ClipboardPaste,
} from 'lucide-react';
import { ACCEPTED_EXTENSIONS, formatBytes, getFileCategory, validateFile } from '../lib/utils';

const STATUS_STYLES = {
  Queued: {
    icon: Clock,
    className:
      'border-paper-line bg-paper-well text-ink-muted dark:border-paper-darkLine dark:bg-paper-darkWell dark:text-ink-darkMuted',
  },
  Processing: {
    icon: Loader2,
    className:
      'border-terracotta-border bg-terracotta-soft text-terracotta dark:border-[#6E3C2D] dark:bg-[#31211B] dark:text-[#F4B4A0]',
    spin: true,
  },
  Done: {
    icon: CheckCircle2,
    className:
      'border-sage-border bg-sage-soft text-[#3F5748] dark:border-[#3E5245] dark:bg-[#232F27] dark:text-[#A4C5AF]',
  },
  Error: {
    icon: AlertCircle,
    className:
      'border-crimson-border bg-crimson-soft text-[#8F342E] dark:border-[#6B3B36] dark:bg-[#33211F] dark:text-[#EBA8A2]',
  },
};

function FileIcon({ file }) {
  const cat = getFileCategory(file);
  if (cat === 'image') return <FileImage className="h-5 w-5 text-terracotta" />;
  if (cat === 'pdf') return <FileText className="h-5 w-5 text-crimson" />;
  if (cat === 'docx') return <FileType className="h-5 w-5 text-sage" />;
  return <FileText className="h-5 w-5 text-ink-muted" />;
}

export default function FileDropzone({
  queue = [],
  activeFileId = null,
  onFilesAdded,
  onSelectFile,
  onRemoveFile,
  multiple = true,
  compact = false,
  enablePaste = true,
  label = 'Place a resume, PDF, or image slip here',
  hint = 'PDF, PNG, JPG, WEBP, TXT, DOCX · Maximum 10 MB per sheet',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleIncomingFiles = useCallback(
    (fileList) => {
      const files = Array.from(fileList || []);
      if (!files.length) return;

      const accepted = [];
      const errors = [];

      for (const file of files) {
        const res = validateFile(file);
        if (res.valid) {
          accepted.push(file);
        } else {
          errors.push(res.error);
        }
      }

      if (errors.length) {
        setValidationError(errors[0]);
      } else {
        setValidationError('');
      }

      if (accepted.length) {
        onFilesAdded?.(multiple ? accepted : [accepted[0]]);
      }
    },
    [multiple, onFilesAdded]
  );

  useEffect(() => {
    if (!enablePaste) return undefined;
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const ext = file.type.split('/')[1] || 'png';
            const renamed = new File(
              [file],
              `clipboard-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`,
              { type: file.type }
            );
            pastedFiles.push(renamed);
          }
        }
      }
      if (pastedFiles.length) {
        e.preventDefault();
        handleIncomingFiles(pastedFiles);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [enablePaste, handleIncomingFiles]);

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    handleIncomingFiles(e.dataTransfer?.files);
  };

  return (
    <div className="space-y-3">
      {/* Stitched Paper Drop Sheet */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`group relative cursor-pointer rounded-[16px] border-2 border-dashed transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-terracotta/40 ${
          compact ? 'px-5 py-6' : 'px-6 py-10'
        } ${
          dragging
            ? 'scale-[1.005] border-terracotta bg-terracotta-soft/50 shadow-paper-lifted dark:bg-[#31211B]/50'
            : 'border-paper-line bg-paper-card/80 shadow-paper-sm hover:border-terracotta/60 hover:bg-paper-card dark:border-paper-darkLine dark:bg-paper-darkCard/80 dark:hover:border-terracotta/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={ACCEPTED_EXTENSIONS.join(',')}
          className="hidden"
          onChange={(e) => {
            handleIncomingFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col items-center text-center">
          <div
            className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
              dragging
                ? 'border-terracotta bg-terracotta text-white shadow-paper-sm'
                : 'border-paper-line bg-paper-well text-terracotta shadow-debossed group-hover:scale-105 dark:border-paper-darkLine dark:bg-paper-darkWell'
            }`}
          >
            <UploadCloud className="h-5 w-5" />
          </div>

          <p className="font-serif text-lg font-semibold text-ink dark:text-ink-dark">{label}</p>
          <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">{hint}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <span className="btn-primary py-1.5 px-4 text-xs">Browse Sheets</span>
            {enablePaste && (
              <span className="paper-pill">
                <ClipboardPaste className="h-3.5 w-3.5 text-ink-soft" />
                Paste image (Ctrl+V)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Inline Validation Error */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-crimson-border bg-crimson-soft px-3.5 py-2.5 text-xs font-medium text-[#8F342E] dark:border-[#6B3B36] dark:bg-[#33211F] dark:text-[#EBA8A2]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{validationError}</span>
          <button
            type="button"
            onClick={() => setValidationError('')}
            className="rounded p-0.5 hover:bg-black/5"
            aria-label="Clear error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Stacked Index Card Queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((item) => {
            const statusMeta = STATUS_STYLES[item.status] || STATUS_STYLES.Queued;
            const StatusIcon = statusMeta.icon;
            const isActive = item.id === activeFileId;

            return (
              <div
                key={item.id}
                onClick={() => onSelectFile?.(item.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition duration-150 active:translate-y-[1px] ${
                  isActive
                    ? 'border-terracotta/70 bg-paper-card shadow-paper-sm ring-1 ring-terracotta/25 dark:bg-paper-darkCard'
                    : 'border-paper-line/80 bg-paper-card/70 hover:bg-paper-card dark:border-paper-darkLine dark:bg-paper-darkCard/70'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-paper-line bg-paper-well shadow-debossed dark:border-paper-darkLine dark:bg-paper-darkWell">
                  {item.previewUrl && getFileCategory(item.file) === 'image' ? (
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileIcon file={item.file} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink dark:text-ink-dark">
                    {item.file.name}
                  </p>
                  <p className="font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
                    {formatBytes(item.file.size)}
                    {item.confidence !== null && item.confidence !== undefined
                      ? ` · ${item.confidence}% conf.`
                      : ''}
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                >
                  <StatusIcon className={`h-3 w-3 ${statusMeta.spin ? 'animate-spin' : ''}`} />
                  {item.status}
                </span>

                {onRemoveFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(item.id);
                    }}
                    className="rounded-lg p-1.5 text-ink-soft transition hover:bg-crimson-soft hover:text-crimson"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
