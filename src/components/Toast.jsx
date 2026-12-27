import React from 'react';
import { X } from 'lucide-react';

const TONE_MAP = {
  success: { marker: 'bg-swiss-green', label: 'OK' },
  error: { marker: 'bg-swiss-red', label: 'ERROR' },
  warning: { marker: 'bg-swiss-amber', label: 'NOTICE' },
  info: { marker: 'bg-swiss-cobalt', label: 'INFO' },
};

export default function Toast({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="no-print fixed bottom-[156px] right-4 z-50 flex w-[calc(100vw-2rem)] max-w-xs flex-col gap-2 sm:bottom-[116px] sm:right-6"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone = TONE_MAP[toast.type] || TONE_MAP.info;
        return (
          <div
            key={toast.id}
            className="animate-swiss-enter sw-surface flex items-start gap-3 border-l-[3px] px-3.5 py-2.5 text-xs"
            style={{
              borderLeftColor:
                toast.type === 'success'
                  ? '#16845B'
                  : toast.type === 'error'
                    ? '#E53935'
                    : toast.type === 'warning'
                      ? '#D99016'
                      : '#2457D6',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex items-center gap-1.5">
                <span className={`inline-block h-1.5 w-1.5 ${tone.marker}`} />
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-swiss-grey dark:text-swiss-darkGrey">
                  {toast.title || tone.label}
                </span>
              </div>
              <p className="text-[12px] leading-snug text-swiss-graphite dark:text-swiss-darkInk">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              className="p-0.5 text-swiss-grey transition-colors hover:text-swiss-graphite dark:text-swiss-darkGrey dark:hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
