import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Languages, Cpu, Sparkles } from 'lucide-react';
import FileDropzone from '../components/FileDropzone';
import OcrViewer from '../components/OcrViewer';
import { extractOcr, uploadDocument } from '../lib/api';
import { OCR_LANGUAGES } from '../lib/ocr';
import {
  copyToClipboard,
  downloadJson,
  downloadText,
  getFileCategory,
  saveDraft,
  SAMPLE_RESUME,
} from '../lib/utils';

export default function UploadOcr({ settings, onUpdateSettings, onSaveHistory, onNotify }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [text, setText] = useState(location.state?.text || '');
  const [confidence, setConfidence] = useState(location.state?.confidence ?? null);
  const [engine, setEngine] = useState(location.state?.engine || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  const urlsRef = useRef([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const activeItem = queue.find((item) => item.id === activeId) || null;

  const processItem = useCallback(
    async (item) => {
      setIsProcessing(true);
      setProgress(5);
      setStatusText(`Preparing ${item.file.name}...`);
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'Processing' } : q))
      );

      try {
        await uploadDocument(item.file, (pct) => {
          if (settings.ocrEngine === 'backend') {
            setProgress(Math.min(30, Math.round(pct * 0.3)));
          }
        });

        const result = await extractOcr(item.file, {
          engine: settings.ocrEngine,
          language: settings.ocrLanguage,
          onProgress: ({ progress: p, status }) => {
            setProgress(p);
            setStatusText(status);
          },
        });

        setText(result.text);
        setConfidence(result.confidence);
        setEngine(result.engine);
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: 'Done',
                  text: result.text,
                  confidence: result.confidence,
                  engine: result.engine,
                }
              : q
          )
        );

        onSaveHistory?.({
          fileName: item.file.name,
          fileType: getFileCategory(item.file),
          fileSize: item.file.size,
          text: result.text,
          confidence: result.confidence,
          engine: result.engine,
          status: 'Done',
          kind: 'ocr',
        });

        if (result.fallbackUsed) {
          onNotify?.({
            type: 'warning',
            title: 'Local fallback used',
            message: 'Backend OCR endpoint was unavailable; transcribed locally with Tesseract.js / PDF.js.',
          });
        } else {
          onNotify?.({
            type: 'success',
            title: 'Transcription complete',
            message: `Extracted text from ${item.file.name} (${result.confidence}% confidence).`,
          });
        }
      } catch (err) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'Error', error: err?.message } : q
          )
        );
        onNotify?.({
          type: 'error',
          title: 'Extraction failed',
          message: err?.message || 'Could not extract text from this sheet.',
        });
      } finally {
        setIsProcessing(false);
        setProgress(0);
        setStatusText('');
      }
    },
    [settings.ocrEngine, settings.ocrLanguage, onSaveHistory, onNotify]
  );

  const handleFilesAdded = useCallback(
    (files) => {
      const created = files.map((file) => {
        const previewUrl = URL.createObjectURL(file);
        urlsRef.current.push(previewUrl);
        return {
          id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          file,
          previewUrl,
          status: 'Queued',
          text: '',
          confidence: null,
          engine: '',
        };
      });

      setQueue((prev) => [...created, ...prev]);
      const first = created[0];
      setActiveId(first.id);
      processItem(first);
    },
    [processItem]
  );

  const handleSelectFile = (id) => {
    setActiveId(id);
    const found = queue.find((q) => q.id === id);
    if (!found) return;
    if (found.text) {
      setText(found.text);
      setConfidence(found.confidence);
      setEngine(found.engine);
    } else if (found.status === 'Queued') {
      processItem(found);
    }
  };

  const handleRemoveFile = (id) => {
    setQueue((prev) => {
      const next = prev.filter((q) => q.id !== id);
      if (id === activeId) {
        const fallback = next[0] || null;
        setActiveId(fallback?.id || null);
        setText(fallback?.text || '');
        setConfidence(fallback?.confidence ?? null);
        setEngine(fallback?.engine || '');
      }
      return next;
    });
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(text);
    onNotify?.({
      type: ok ? 'success' : 'error',
      message: ok ? 'Transcript copied to clipboard.' : 'Failed to copy text.',
    });
  };

  const handleDownloadTxt = () => {
    const base = (activeItem?.file?.name || 'matchforge-ocr').replace(/\.[^/.]+$/, '');
    downloadText(text, `${base}.txt`);
    onNotify?.({ type: 'success', message: `Saved ${base}.txt` });
  };

  const handleDownloadJson = () => {
    const base = (activeItem?.file?.name || 'matchforge-ocr').replace(/\.[^/.]+$/, '');
    downloadJson(
      {
        fileName: activeItem?.file?.name || 'manual-input',
        engine,
        confidence,
        language: settings.ocrLanguage,
        extractedAt: new Date().toISOString(),
        text,
      },
      `${base}.json`
    );
    onNotify?.({ type: 'success', message: `Saved ${base}.json` });
  };

  const handleClear = () => {
    setText('');
    setConfidence(null);
    setEngine('');
    setActiveId(null);
  };

  const handleSendToMatch = () => {
    const fileName = activeItem?.file?.name || location.state?.fileName || 'Extracted Resume';
    saveDraft({ sourceText: text, fileName, confidence });
    navigate('/matches', {
      state: { sourceText: text, fileName, confidence },
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & Stationery Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
            Transcription Desk
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink dark:text-ink-dark">
            Upload &amp; OCR Studio
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Scan PDFs, DOCX, TXT, or images and inspect transcripts side-by-side before matching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Language Pill */}
          <div className="paper-pill py-1.5">
            <Languages className="h-3.5 w-3.5 text-ink-soft" />
            <select
              value={settings.ocrLanguage}
              onChange={(e) => onUpdateSettings?.({ ocrLanguage: e.target.value })}
              className="bg-transparent text-xs font-medium text-ink focus:outline-none dark:text-ink-dark"
              aria-label="OCR language"
            >
              {OCR_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="dark:bg-paper-darkCard">
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Engine Toggle */}
          <div className="flex items-center gap-1 rounded-full border border-paper-line bg-paper-well p-1 shadow-debossed dark:border-paper-darkLine dark:bg-paper-darkWell">
            <button
              type="button"
              onClick={() => onUpdateSettings?.({ ocrEngine: 'client' })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition active:translate-y-[1px] ${
                settings.ocrEngine === 'client'
                  ? 'bg-terracotta text-white shadow-paper-sm'
                  : 'text-ink-muted hover:text-ink dark:text-ink-darkMuted dark:hover:text-ink-dark'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Tesseract.js
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings?.({ ocrEngine: 'backend' })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition active:translate-y-[1px] ${
                settings.ocrEngine === 'backend'
                  ? 'bg-terracotta text-white shadow-paper-sm'
                  : 'text-ink-muted hover:text-ink dark:text-ink-darkMuted dark:hover:text-ink-dark'
              }`}
            >
              Backend API
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setText(SAMPLE_RESUME);
              setConfidence(100);
              setEngine('sample-data');
              onNotify?.({ type: 'info', message: 'Placed sample resume onto the transcript pad.' });
            }}
            className="btn-secondary py-2 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-terracotta" />
            Sample Text
          </button>
        </div>
      </div>

      {/* Drop Sheet */}
      <FileDropzone
        queue={queue}
        activeFileId={activeId}
        onFilesAdded={handleFilesAdded}
        onSelectFile={handleSelectFile}
        onRemoveFile={handleRemoveFile}
        compact={queue.length > 0 || Boolean(text)}
      />

      {/* Split-Pane Viewer */}
      <OcrViewer
        file={activeItem?.file || null}
        previewUrl={activeItem?.previewUrl || null}
        text={text}
        onTextChange={setText}
        confidence={confidence}
        engine={engine}
        isProcessing={isProcessing}
        progress={progress}
        statusText={statusText}
        onRerun={() => activeItem && processItem(activeItem)}
        onCopy={handleCopy}
        onDownloadTxt={handleDownloadTxt}
        onDownloadJson={handleDownloadJson}
        onClear={handleClear}
        onSendToMatch={handleSendToMatch}
      />
    </div>
  );
}
