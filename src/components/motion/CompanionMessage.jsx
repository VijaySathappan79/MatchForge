import React from 'react';
import { X } from 'lucide-react';
import { useMotion } from './MotionProvider';

const STATE_ACCENT = {
  idle: 'border-l-swiss-graphite dark:border-l-swiss-darkInk',
  empty: 'border-l-swiss-graphite dark:border-l-swiss-darkInk',
  upload: 'border-l-swiss-cobalt',
  ocr: 'border-l-swiss-red',
  evaluating: 'border-l-swiss-red',
  ai_insights: 'border-l-swiss-cobalt',
  success: 'border-l-swiss-green',
  error: 'border-l-swiss-red',
};

/**
 * Compact Swiss contextual message popover for the MatchForge companion.
 */
export default function CompanionMessage({ message, state = 'idle', onDismiss }) {
  const { prefs, effectiveReduced } = useMotion();

  if (!message || prefs.companionMuted) return null;

  const accent = STATE_ACCENT[state] || STATE_ACCENT.idle;

  return (
    <div
      role="status"
      className={`pointer-events-auto relative mb-2 max-w-[224px] border border-l-[2px] border-swiss-grid bg-swiss-white px-3 py-2 text-[11px] leading-snug text-swiss-graphite shadow-[0_6px_20px_-6px_rgba(0,0,0,0.14)] dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk ${accent} ${
        effectiveReduced ? '' : 'mf-msg-enter'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1">{message}</p>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss tip"
            className="mt-0.5 shrink-0 text-swiss-grey/70 transition-colors hover:text-swiss-graphite dark:hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
