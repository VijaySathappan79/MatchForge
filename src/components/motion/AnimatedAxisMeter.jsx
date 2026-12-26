import React, { useEffect, useState } from 'react';
import { useMotion } from './MotionProvider';

/**
 * GPU-composited horizontal Swiss score meter using transform: scaleX().
 * Supports staggered entrance, optional projected band, and tick ruler overlay.
 */
export default function AnimatedAxisMeter({
  value = 0,
  projectedValue = null,
  barClassName = 'bg-swiss-graphite dark:bg-swiss-darkInk',
  heightClass = 'h-[6px]',
  delayMs = 0,
  showTicks = true,
  className = '',
  markerTitle = '',
}) {
  const { effectiveReduced } = useMotion();
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const clampedProj =
    projectedValue !== null && projectedValue !== undefined && Number.isFinite(Number(projectedValue))
      ? Math.max(0, Math.min(100, Number(projectedValue)))
      : null;

  const [entered, setEntered] = useState(effectiveReduced);

  useEffect(() => {
    if (effectiveReduced) {
      setEntered(true);
      return undefined;
    }
    setEntered(false);
    const id = setTimeout(() => setEntered(true), Math.max(24, delayMs));
    return () => clearTimeout(id);
  }, [clamped, clampedProj, delayMs, effectiveReduced]);

  return (
    <div
      className={`sw-bar-track ${showTicks ? 'sw-bar-track-ticks' : ''} ${heightClass} ${className}`}
    >
      {clampedProj !== null && (
        <div
          className="absolute inset-y-0 left-0 origin-left bg-swiss-green/25"
          style={{
            width: '100%',
            transform: `scaleX(${entered ? clampedProj / 100 : 0})`,
            transition: effectiveReduced
              ? 'none'
              : `transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs + 140}ms`,
          }}
        />
      )}
      <div
        className={`relative z-10 h-full w-full origin-left ${barClassName}`}
        style={{
          transform: `scaleX(${entered ? clamped / 100 : 0})`,
          transition: effectiveReduced
            ? 'none'
            : `transform 560ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      />
      {clampedProj !== null && (
        <div
          className="absolute inset-y-0 z-20 w-[2px] bg-swiss-graphite transition-opacity duration-300 dark:bg-swiss-darkInk"
          style={{
            left: `min(calc(${clampedProj}% - 1px), calc(100% - 2px))`,
            opacity: entered ? 1 : 0,
            transitionDelay: effectiveReduced ? '0ms' : `${delayMs + 340}ms`,
          }}
          title={markerTitle || `Projected: ${clampedProj.toFixed(1)}%`}
        />
      )}
    </div>
  );
}
