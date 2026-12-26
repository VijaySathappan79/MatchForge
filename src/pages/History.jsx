import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Trash2,
  Download,
  Eye,
  X,
  ArrowUpDown,
  FileText,
  GitCompareArrows,
} from 'lucide-react';
import { downloadJson, formatDate, getScoreTone } from '../lib/utils';

export default function History({
  history = [],
  globalSearch = '',
  onDeleteHistory,
  onClearHistory,
  onNotify,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(globalSearch);
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const q = (query || globalSearch || '').trim().toLowerCase();
    const list = history.filter((item) => {
      if (typeFilter !== 'all' && (item.fileType || item.kind) !== typeFilter) return false;
      if (!q) return true;
      return (
        (item.fileName || '').toLowerCase().includes(q) ||
        (item.text || '').toLowerCase().includes(q) ||
        (item.engine || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') {
        return (Number(b.matchScore) || -1) - (Number(a.matchScore) || -1);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [history, query, globalSearch, typeFilter, sortBy]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
            Filing Cabinet
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-ink dark:text-ink-dark">
            Archive &amp; History
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Browse, filter, inspect, export, or re-open past index cards and evaluations.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                downloadJson(history, `matchforge-history-${Date.now()}.json`);
                onNotify?.({ type: 'success', message: 'Exported archive as JSON.' });
              }}
              className="btn-secondary text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export All
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear all archived history items?')) {
                  onClearHistory?.();
                  onNotify?.({ type: 'info', message: 'Archive cleared.' });
                }
              }}
              className="btn-secondary border-crimson-border text-xs text-crimson hover:bg-crimson-soft"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="paper-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, keyword, or engine..."
            className="paper-input py-2 pl-10 text-xs"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="paper-input w-auto py-2 text-xs"
          aria-label="Filter by type"
        >
          <option value="all">All Types</option>
          <option value="pdf">PDF</option>
          <option value="image">Image</option>
          <option value="docx">DOCX</option>
          <option value="txt">TXT</option>
          <option value="match">Matches</option>
        </select>

        <button
          type="button"
          onClick={() => setSortBy((s) => (s === 'date' ? 'score' : 'date'))}
          className="btn-secondary py-2 text-xs"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          Sort: {sortBy === 'date' ? 'Newest' : 'Score'}
        </button>
      </div>

      {/* Ledger Table */}
      <div className="paper-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <FileText className="h-9 w-9 text-ink-soft/60" />
            <p className="mt-3 font-serif text-lg font-semibold text-ink dark:text-ink-dark">
              No archived slips found
            </p>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              {history.length
                ? 'Try clearing your search or changing the type filter.'
                : 'Process a sheet in OCR Studio or run a match to start your archive.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-dashed border-paper-line bg-paper-well/60 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted dark:border-paper-darkLine dark:bg-paper-darkWell/60 dark:text-ink-darkMuted">
                <tr>
                  <th className="px-5 py-3">Document</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">OCR / Score</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-paper-line dark:divide-paper-darkLine">
                {filtered.map((item) => {
                  const scoreTone = getScoreTone(item.matchScore);
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-paper-well/40 dark:hover:bg-paper-darkWell/40"
                    >
                      <td className="px-5 py-3.5">
                        <p className="max-w-xs truncate font-serif text-[15px] font-semibold text-ink dark:text-ink-dark">
                          {item.fileName || 'Untitled'}
                        </p>
                        <p className="font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
                          {item.engine || 'local'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md border border-paper-line bg-paper-well px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink-muted dark:border-paper-darkLine dark:bg-paper-darkWell dark:text-ink-darkMuted">
                          {item.fileType || item.kind || 'doc'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {item.matchScore !== undefined && item.matchScore !== null ? (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${scoreTone.badge}`}
                          >
                            {Math.round(item.matchScore)}%
                          </span>
                        ) : item.confidence ? (
                          <span className="font-mono text-xs text-ink-muted dark:text-ink-darkMuted">
                            {item.confidence}% OCR
                          </span>
                        ) : (
                          <span className="text-xs text-ink-soft">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="btn-ghost p-1.5"
                            title="Inspect slip"
                          >
                            <Eye className="h-4 w-4" />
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
                            className="btn-ghost p-1.5"
                            title="Send to Matches"
                          >
                            <GitCompareArrows className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadJson(item, `matchforge-item-${item.id}.json`)
                            }
                            className="btn-ghost p-1.5"
                            title="Export JSON"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteHistory?.(item.id);
                              onNotify?.({ type: 'info', message: 'Entry removed.' });
                            }}
                            className="btn-ghost p-1.5 text-crimson hover:bg-crimson-soft"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspection Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#22201E]/40 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="paper-card paper-fold animate-slide-up flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-dashed border-paper-line px-6 py-4 dark:border-paper-darkLine">
              <div className="min-w-0 pr-4">
                <h3 className="truncate font-serif text-lg font-bold text-ink dark:text-ink-dark">
                  {selected.fileName}
                </h3>
                <p className="font-mono text-[11px] text-ink-muted dark:text-ink-darkMuted">
                  {formatDate(selected.createdAt)} · Engine: {selected.engine || 'local'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="btn-ghost p-1.5"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5">
              <pre className="paper-input whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed">
                {selected.text || 'No text stored for this entry.'}
              </pre>
            </div>
            <div className="flex justify-end gap-2 border-t border-dashed border-paper-line px-6 py-3.5 dark:border-paper-darkLine">
              <button
                type="button"
                onClick={() => {
                  navigate('/matches', {
                    state: {
                      sourceText: selected.text || '',
                      targetText: selected.targetText || '',
                      fileName: selected.fileName,
                    },
                  });
                  setSelected(null);
                }}
                className="btn-primary text-xs"
              >
                Open in Matches
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
