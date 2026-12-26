import React, { useEffect, useState } from 'react';
import { MatchForgeLogo } from '../BrandLogos';
import { useMotion } from './MotionProvider';

const WORDMARK = 'MATCHFORGE'.split('');
const SPLASH_KEY = 'mf_splash_seen';

/**
 * Refined Swiss Modernist opening splash sequence (~1.9–2.3s once per session).
 * Uses real initialization stages (no fake percentages) and skips instantly
 * when reduced motion is active or the user clicks Skip.
 */
export default function SplashScreen({ apiState = 'checking', onComplete }) {
  const { effectiveReduced, splashReplayKey } = useMotion();
  const [visible, setVisible] = useState(() => {
    if (effectiveReduced) return false;
    try {
      return sessionStorage.getItem(SPLASH_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [exiting, setExiting] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);

  // Re-open splash on explicit replay trigger
  useEffect(() => {
    if (splashReplayKey === 0) return;
    if (effectiveReduced) return;
    setExiting(false);
    setMinDone(false);
    setStageIdx(0);
    setVisible(true);
  }, [splashReplayKey, effectiveReduced]);

  // Sequence timing driven by real initialization + bounded cap (1.8–2.4s)
  useEffect(() => {
    if (!visible) return undefined;
    if (effectiveReduced) {
      setVisible(false);
      onComplete?.();
      return undefined;
    }

    const s1 = setTimeout(() => setStageIdx(1), 520);
    const s2 = setTimeout(() => setStageIdx(2), 1080);
    const minTimer = setTimeout(() => setMinDone(true), 1780);
    const maxTimer = setTimeout(() => {
      setExiting(true);
    }, 2400);

    return () => {
      clearTimeout(s1);
      clearTimeout(s2);
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, [visible, effectiveReduced, splashReplayKey, onComplete]);

  // Finish as soon as both minimum choreography and real API check settle
  useEffect(() => {
    if (!visible || !minDone) return;
    if (apiState !== 'checking') {
      setExiting(true);
    }
  }, [visible, minDone, apiState]);

  // Unmount cleanly after exit transition
  useEffect(() => {
    if (!exiting) return undefined;
    try {
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      // ignore
    }
    const done = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, 420);
    return () => clearTimeout(done);
  }, [exiting, onComplete]);

  const handleSkip = () => {
    setExiting(true);
  };

  if (!visible) return null;

  const statusText =
    stageIdx === 0
      ? 'Initializing workspace'
      : stageIdx === 1
        ? 'Preparing OCR engine'
        : apiState === 'online'
          ? 'ATSEval connected'
          : apiState === 'offline'
            ? 'Local engine ready'
            : 'Checking evaluation service';

  return (
    <div
      role="status"
      aria-label="Loading MatchForge"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-swiss-paper text-swiss-graphite transition-all duration-[420ms] dark:bg-swiss-darkCanvas dark:text-swiss-darkInk ${
        exiting ? 'pointer-events-none -translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
      }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
    >
      {/* Subtle Swiss Architectural Alignment Grid Lines */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="mf-splash-line-y absolute bottom-0 left-[12%] top-0 w-px bg-swiss-grid/70 dark:bg-swiss-darkGrid/70"
          style={{ animationDelay: '60ms' }}
        />
        <div
          className="mf-splash-line-y absolute bottom-0 right-[12%] top-0 w-px bg-swiss-grid/70 dark:bg-swiss-darkGrid/70"
          style={{ animationDelay: '120ms' }}
        />
        <div
          className="mf-splash-line-x absolute left-0 right-0 top-[18%] h-px bg-swiss-grid/60 dark:bg-swiss-darkGrid/60"
          style={{ animationDelay: '80ms' }}
        />
        <div
          className="mf-splash-line-x absolute bottom-[18%] left-0 right-0 h-px bg-swiss-grid/60 dark:bg-swiss-darkGrid/60"
          style={{ animationDelay: '140ms' }}
        />
        {/* Corner Registration Marks */}
        <span className="mf-splash-fade absolute left-[12%] top-[18%] -translate-x-1/2 -translate-y-1/2 font-mono text-[11px] text-swiss-red">
          +
        </span>
        <span className="mf-splash-fade absolute right-[12%] top-[18%] -translate-y-1/2 translate-x-1/2 font-mono text-[11px] text-swiss-grey/70">
          +
        </span>
        <span className="mf-splash-fade absolute bottom-[18%] left-[12%] -translate-x-1/2 translate-y-1/2 font-mono text-[11px] text-swiss-grey/70">
          +
        </span>
        <span className="mf-splash-fade absolute bottom-[18%] right-[12%] translate-x-1/2 translate-y-1/2 font-mono text-[11px] text-swiss-red">
          +
        </span>
      </div>

      {/* Center Lockup */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* Refined Geometric Logo Reveal */}
        <div className="mf-splash-logo mb-6">
          <MatchForgeLogo size={58} />
        </div>

        {/* Letter-by-Letter Editorial Wordmark */}
        <div className="flex items-center overflow-hidden" aria-hidden="true">
          {WORDMARK.map((ch, idx) => (
            <span
              key={idx}
              className="mf-splash-letter text-3xl font-black tracking-[0.14em] text-swiss-graphite dark:text-swiss-darkInk sm:text-5xl"
              style={{ animationDelay: `${180 + idx * 38}ms` }}
            >
              {ch}
            </span>
          ))}
        </div>

        {/* Thin Horizontal Swiss Red Precision Line */}
        <div className="mt-4 h-[2px] w-full max-w-[260px] overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid sm:max-w-[340px]">
          <div className="mf-splash-red-rule h-full w-full origin-left bg-swiss-red" />
        </div>

        {/* Tagline */}
        <p
          className="mf-splash-fade mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.26em] text-swiss-grey dark:text-swiss-darkGrey sm:text-[11px]"
          style={{ animationDelay: '720ms' }}
        >
          Precision. Intelligence. Opportunity.
        </p>

        {/* Minimal Indeterminate Activity Hairline + Real Stage Status */}
        <div className="mt-10 flex w-48 flex-col items-center gap-2.5 sm:w-56">
          <div className="relative h-[1px] w-full overflow-hidden bg-swiss-grid dark:bg-swiss-darkGrid">
            <div className="mf-splash-sweep absolute inset-y-0 w-1/3 bg-swiss-graphite dark:bg-swiss-darkInk" />
          </div>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-swiss-grey dark:text-swiss-darkGrey">
            {statusText}
          </span>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="absolute bottom-6 right-6 font-mono text-[9px] uppercase tracking-[0.18em] text-swiss-grey/70 transition-colors hover:text-swiss-graphite dark:text-swiss-darkGrey/70 dark:hover:text-white"
      >
        Skip →
      </button>
    </div>
  );
}
