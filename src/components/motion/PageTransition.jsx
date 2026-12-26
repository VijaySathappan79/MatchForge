import React from 'react';
import { useMotion } from './MotionProvider';

/**
 * Lightweight Swiss fade + subtle vertical slide transition wrapper.
 * Remount via `transitionKey` to trigger smooth crossfade on view/tab changes.
 */
export default function PageTransition({
  children,
  transitionKey,
  className = '',
  delayMs = 0,
}) {
  const { effectiveReduced } = useMotion();

  if (effectiveReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      key={transitionKey}
      className={`mf-page-enter ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
