import React, { useEffect, useRef, useState } from 'react';
import { useMotion } from './MotionProvider';

/**
 * Eased count-up display that preserves exact numerical values.
 * Never fabricates or alters numbers — renders the real target value immediately
 * when animations are disabled or prefers-reduced-motion is active.
 */
export default function AnimatedScore({
  value,
  decimals = 1,
  duration = 720,
  delay = 0,
  suffix = '',
  prefix = '',
  className = '',
  onComplete,
}) {
  const { effectiveReduced } = useMotion();
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState(() => (isValid && effectiveReduced ? value : 0));
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    completedRef.current = false;
    if (!isValid) {
      setDisplay(null);
      onCompleteRef.current?.();
      return undefined;
    }

    if (effectiveReduced) {
      setDisplay(value);
      completedRef.current = true;
      onCompleteRef.current?.();
      return undefined;
    }

    let rafId = null;
    let startTime = null;
    let timerId = null;

    const run = () => {
      const step = (ts) => {
        if (startTime === null) startTime = ts;
        const elapsed = ts - startTime;
        const t = Math.min(1, elapsed / duration);
        // Swiss cubic deceleration (ease-out-cubic)
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(value * eased);

        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplay(value);
          if (!completedRef.current) {
            completedRef.current = true;
            onCompleteRef.current?.();
          }
        }
      };
      rafId = requestAnimationFrame(step);
    };

    if (delay > 0) {
      timerId = setTimeout(run, delay);
    } else {
      run();
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, isValid, duration, delay, effectiveReduced]);

  if (!isValid || display === null) {
    return <span className={className}>—</span>;
  }

  return (
    <span className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
