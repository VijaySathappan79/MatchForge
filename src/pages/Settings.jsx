import React, { useState } from 'react';
import {
  Save,
  RotateCcw,
  Activity,
  CheckCircle2,
  XCircle,
  Loader2,
  Server,
  Cpu,
} from 'lucide-react';
import { checkHealth } from '../lib/api';
import { OCR_LANGUAGES } from '../lib/ocr';
import { DEFAULT_SETTINGS } from '../lib/utils';

export default function Settings({
  settings,
  onUpdateSettings,
  apiStatus,
  onRefreshHealth,
  onNotify,
}) {
  const [form, setForm] = useState({ ...settings });
  const [testing, setTesting] = useState(false);
  const [healthDetails, setHealthDetails] = useState(apiStatus?.data || null);

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateSettings?.(form);
    onNotify?.({ type: 'success', message: 'Preferences saved to browser storage.' });
    onRefreshHealth?.(form.apiBaseUrl);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await checkHealth(form.apiBaseUrl);
      setHealthDetails(res.data);
      if (res.online) {
        onNotify?.({
          type: 'success',
          title: 'API Connection Verified',
          message: `ATSEval responded in ${res.latencyMs}ms (status: ${res.data?.status || 'ok'}).`,
        });
      } else {
        onNotify?.({
          type: 'warning',
          title: 'API Unreachable',
          message: `${res.error}. Local Tesseract.js OCR & keyword fallback remain ready.`,
        });
      }
      onRefreshHealth?.(form.apiBaseUrl);
    } finally {
      setTesting(false);
    }
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_SETTINGS });
    onUpdateSettings?.(DEFAULT_SETTINGS);
    onNotify?.({ type: 'info', message: 'Preferences reset to defaults.' });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          Stationery Setup
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink dark:text-ink-dark">
          Preferences &amp; API
        </h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
          Configure OCR engine, default language, locale/region, and your ATSEval endpoint.
        </p>
      </div>

      <form onSubmit={handleSave} className="paper-card paper-fold space-y-6 p-6">
        {/* OCR Engine */}
        <div>
          <label className="font-serif text-base font-bold text-ink dark:text-ink-dark">
            Default OCR Engine
          </label>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-ink-darkMuted">
            ATSEval v3.0.0 evaluates plain/OCR text statelessly. Use client-side Tesseract.js for instant local extraction, or Backend API for custom OCR servers.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, ocrEngine: 'client' }))}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition active:translate-y-[1px] ${
                form.ocrEngine === 'client'
                  ? 'border-terracotta/70 bg-terracotta-soft/60 shadow-paper-sm ring-1 ring-terracotta/25 dark:bg-[#31211B]/60'
                  : 'border-paper-line bg-paper-bg/60 hover:bg-paper-well/60 dark:border-paper-darkLine dark:bg-paper-darkWell/40'
              }`}
            >
              <Cpu className="mt-0.5 h-5 w-5 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-ink dark:text-ink-dark">
                  Client-side (Tesseract.js)
                </p>
                <p className="mt-0.5 text-xs text-ink-muted dark:text-ink-darkMuted">
                  Private, works offline, PDF.js embedded text + canvas OCR.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, ocrEngine: 'backend' }))}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition active:translate-y-[1px] ${
                form.ocrEngine === 'backend'
                  ? 'border-terracotta/70 bg-terracotta-soft/60 shadow-paper-sm ring-1 ring-terracotta/25 dark:bg-[#31211B]/60'
                  : 'border-paper-line bg-paper-bg/60 hover:bg-paper-well/60 dark:border-paper-darkLine dark:bg-paper-darkWell/40'
              }`}
            >
              <Server className="mt-0.5 h-5 w-5 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-ink dark:text-ink-dark">
                  Backend OCR API
                </p>
                <p className="mt-0.5 text-xs text-ink-muted dark:text-ink-darkMuted">
                  Calls <code className="font-mono">/ocr/extract</code> with automatic local fallback.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* API URL */}
        <div className="border-t border-dashed border-paper-line pt-5 dark:border-paper-darkLine">
          <label
            htmlFor="apiBaseUrl"
            className="font-serif text-base font-bold text-ink dark:text-ink-dark"
          >
            ATSEval / Backend API Base URL
          </label>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-ink-darkMuted">
            Production default: <code className="font-mono">https://atseval.onrender.com</code>
          </p>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="apiBaseUrl"
              type="url"
              value={form.apiBaseUrl}
              onChange={(e) => setForm((f) => ({ ...f, apiBaseUrl: e.target.value }))}
              placeholder="https://atseval.onrender.com"
              className="paper-input font-mono text-xs"
            />
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="btn-secondary shrink-0 text-xs"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Activity className="h-3.5 w-3.5" />
              )}
              Test /health
            </button>
          </div>
        </div>

        {/* Language, Locale, Region */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-ink dark:text-ink-dark">
              OCR Language
            </label>
            <select
              value={form.ocrLanguage}
              onChange={(e) => setForm((f) => ({ ...f, ocrLanguage: e.target.value }))}
              className="paper-input mt-1.5 text-xs"
            >
              {OCR_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} ({lang.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink dark:text-ink-dark">
              API Locale
            </label>
            <select
              value={form.locale}
              onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
              className="paper-input mt-1.5 text-xs"
            >
              <option value="en">English (en)</option>
              <option value="de">German (de)</option>
              <option value="fr">French (fr)</option>
              <option value="es">Spanish (es)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink dark:text-ink-dark">
              Region Code
            </label>
            <select
              value={form.region}
              onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
              className="paper-input mt-1.5 text-xs"
            >
              <option value="IN">India (IN)</option>
              <option value="US">United States (US)</option>
              <option value="DE">Germany (DE)</option>
            </select>
          </div>
        </div>

        {/* Max Recommendations */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-ink dark:text-ink-dark">
              Max Recommendations (top_n_recommendations)
            </label>
            <span className="font-mono text-xs font-bold text-terracotta">
              {form.topNRecommendations}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="50"
            value={form.topNRecommendations}
            onChange={(e) =>
              setForm((f) => ({ ...f, topNRecommendations: Number(e.target.value) }))
            }
            className="mt-2 w-full accent-terracotta"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-paper-line pt-5 dark:border-paper-darkLine">
          <button type="button" onClick={handleReset} className="btn-ghost text-xs">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <button type="submit" className="btn-primary text-xs">
            <Save className="h-3.5 w-3.5" />
            Save Preferences
          </button>
        </div>
      </form>

      {/* Live API Health Slip */}
      <div className="paper-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-base font-bold text-ink dark:text-ink-dark">
            Live ATSEval Health Receipt
          </h2>
          {apiStatus?.state === 'online' ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-sage-border bg-sage-soft px-2.5 py-0.5 text-xs font-semibold text-[#3F5748] dark:border-[#3E5245] dark:bg-[#232F27] dark:text-[#A4C5AF]">
              <CheckCircle2 className="h-3.5 w-3.5 text-sage" />
              Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-highlighter-border bg-highlighter-soft px-2.5 py-0.5 text-xs font-semibold text-highlighter-ink dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter">
              <XCircle className="h-3.5 w-3.5" />
              Offline / Fallback
            </span>
          )}
        </div>

        {healthDetails ? (
          <pre className="paper-input mt-3 max-h-64 overflow-auto p-3.5 font-mono text-[11px] leading-relaxed">
            {JSON.stringify(healthDetails, null, 2)}
          </pre>
        ) : (
          <p className="mt-2 text-xs text-ink-muted dark:text-ink-darkMuted">
            Click &ldquo;Test /health&rdquo; above to inspect the ML classifier, RAG knowledge base, spaCy NER, and active AI provider readiness.
          </p>
        )}
      </div>
    </div>
  );
}
