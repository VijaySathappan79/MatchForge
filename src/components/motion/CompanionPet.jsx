import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { useMotion } from './MotionProvider';
import CompanionMessage from './CompanionMessage';
import MotionSettings from './MotionSettings';

const POS_KEY = 'mf_forgecat_pos_v5';
const CAT_W = 90;
const CAT_H = 86;
const MARGIN = 14;

const STATE_META = {
  empty: { label: 'Ready', dot: 'bg-swiss-graphite dark:bg-swiss-darkInk' },
  idle: { label: 'Idle', dot: 'bg-swiss-grey' },
  upload: { label: 'Document Added', dot: 'bg-swiss-cobalt' },
  ocr: { label: 'Scanning OCR', dot: 'bg-swiss-red' },
  evaluating: { label: 'Evaluating', dot: 'bg-swiss-red' },
  ai_insights: { label: 'Thinking', dot: 'bg-swiss-cobalt' },
  success: { label: 'Complete', dot: 'bg-swiss-green' },
  error: { label: 'Needs Attention', dot: 'bg-swiss-red' },
};

const PURR_LINES = ['purr~', 'mew!', 'looks sharp!', 'ready to forge', 'mrrp!'];
const THROW_LINES = ['wheee!', 'boing!', 'safe landing!', 'zoom!', 'nice toss!'];

function getDefaultPos() {
  if (typeof window === 'undefined') return { x: 20, y: 20 };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const chatHalfW = Math.min(384, (vw - 32) / 2); // matches max-w-3xl (768px)
  const fitsBeside = vw >= 980;
  if (fitsBeside) {
    // Immediately next to the right edge of the centered floating chat box
    return clampPos(Math.round(vw / 2 + chatHalfW + 14), Math.round(vh - CAT_H - 26));
  }
  // On compact/phone screens, sit neatly right on the top-right shoulder of the chat box
  return clampPos(vw - CAT_W - 16, vh - CAT_H - 132);
}

function clampPos(x, y) {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(MARGIN, window.innerWidth - CAT_W - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - CAT_H - MARGIN);
  return {
    x: Math.min(maxX, Math.max(MARGIN, x)),
    y: Math.min(maxY, Math.max(MARGIN, y)),
  };
}

function readSavedPos() {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (!raw) return getDefaultPos();
    const p = JSON.parse(raw);
    if (typeof p?.x === 'number' && typeof p?.y === 'number') {
      return clampPos(p.x, p.y);
    }
  } catch {
    // ignore
  }
  return getDefaultPos();
}

/**
 * Interactive minimalist Swiss Cat companion ("ForgeCat").
 * Features:
 * - Drag & throw physics (pointer capture for mouse & touch, velocity throw,
 *   gravity, wall/floor bounce, restitution damping, tilt while flying)
 * - Full cat animations (breathing, tail wag, blinking, cursor tracking,
 *   10s inactivity sleep with Zzz, happy bounce + floating hearts on click)
 * - All 8 live MatchForge application states + compact controls panel
 */
export default function CompanionPet() {
  const {
    prefs,
    updatePrefs,
    effectiveReduced,
    pageHidden,
    companionState,
    companionMessage,
    signalCompanion,
    clearCompanionMessage,
  } = useMotion();

  const [pos, setPos] = useState(readSavedPos);
  const [dragging, setDragging] = useState(false);
  const [flying, setFlying] = useState(false);
  const [tilt, setTilt] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });
  const [hearts, setHearts] = useState([]);

  const petRef = useRef(null);
  const btnRef = useRef(null);
  const dragRef = useRef(null);
  const physicsRafRef = useRef(null);
  const posRef = useRef(pos);
  const sleepTimerRef = useRef(null);
  const bounceTimerRef = useRef(null);
  const heartTimersRef = useRef([]);
  const heartIdRef = useRef(0);

  posRef.current = pos;

  const isBusyState =
    companionState === 'ocr' ||
    companionState === 'evaluating' ||
    companionState === 'ai_insights';
  const animateAmbient = !effectiveReduced && !pageHidden;

  // Persist resting position
  const savePos = useCallback((p) => {
    try {
      localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(p.x), y: Math.round(p.y) }));
    } catch {
      // ignore
    }
  }, []);

  // Re-clamp cleanly on window resize
  useEffect(() => {
    const onResize = () => {
      setPos((prev) => {
        const next = clampPos(prev.x, prev.y);
        savePos(next);
        return next;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [savePos]);

  const stopPhysics = useCallback(() => {
    if (physicsRafRef.current) {
      cancelAnimationFrame(physicsRafRef.current);
      physicsRafRef.current = null;
    }
    setFlying(false);
    setTilt(0);
  }, []);

  const resetSleepTimer = useCallback(() => {
    setSleeping(false);
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    sleepTimerRef.current = setTimeout(() => {
      setSleeping(true);
    }, 10000);
  }, []);

  useEffect(() => {
    if (companionState !== 'idle' && companionState !== 'empty') {
      resetSleepTimer();
    }
  }, [companionState, resetSleepTimer]);

  // Cursor tracking + 10s inactivity sleep timer
  useEffect(() => {
    if (!prefs.companionVisible) return undefined;
    resetSleepTimer();

    const onMove = (e) => {
      resetSleepTimer();
      if (effectiveReduced || isBusyState || dragging || flying) return;
      const el = petRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const ang = Math.atan2(dy, dx);
      const dist = Math.min(2.4, Math.hypot(dx, dy) / 80);
      setPupil({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist });
    };

    const onKey = () => resetSleepTimer();

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('keydown', onKey, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [prefs.companionVisible, effectiveReduced, isBusyState, dragging, flying, resetSleepTimer]);

  // Occasional blinking when awake
  useEffect(() => {
    if (!prefs.companionVisible || !animateAmbient || sleeping || companionState === 'success') {
      return undefined;
    }
    let t1;
    let t2;
    let active = true;
    const loop = () => {
      if (!active) return;
      t1 = setTimeout(() => {
        if (!active) return;
        setBlinking(true);
        t2 = setTimeout(() => {
          if (!active) return;
          setBlinking(false);
          loop();
        }, 160);
      }, 2900 + Math.random() * 3200);
    };
    loop();
    return () => {
      active = false;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [prefs.companionVisible, animateAmbient, sleeping, companionState]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    if (panelOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  useEffect(() => {
    return () => {
      stopPhysics();
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      heartTimersRef.current.forEach((id) => clearTimeout(id));
    };
  }, [stopPhysics]);

  // Launch cat with velocity, gravity, and elastic wall/floor bounces
  const launchPhysics = useCallback(
    (initialVx, initialVy) => {
      stopPhysics();
      if (effectiveReduced) {
        savePos(posRef.current);
        return;
      }

      let x = posRef.current.x;
      let y = posRef.current.y;
      let vx = Math.max(-1600, Math.min(1600, initialVx));
      let vy = Math.max(-1600, Math.min(1600, initialVy));
      const gravity = 1950;
      const bounce = 0.56;
      const airDrag = 0.992;
      const floorFriction = 0.84;
      let lastTs = performance.now();
      let bounced = false;

      setFlying(true);
      const speedMag = Math.hypot(vx, vy);
      if (speedMag > 360) {
        const line = THROW_LINES[Math.floor(Math.random() * THROW_LINES.length)];
        signalCompanion('idle', line, 2000);
      }

      const step = (ts) => {
        const dt = Math.min(0.032, (ts - lastTs) / 1000);
        lastTs = ts;

        const minX = MARGIN;
        const maxX = Math.max(MARGIN, window.innerWidth - CAT_W - MARGIN);
        const minY = MARGIN;
        const maxY = Math.max(MARGIN, window.innerHeight - CAT_H - MARGIN);

        vy += gravity * dt;
        vx *= airDrag;
        x += vx * dt;
        y += vy * dt;

        if (x < minX) {
          x = minX;
          vx = Math.abs(vx) * bounce;
          bounced = true;
        } else if (x > maxX) {
          x = maxX;
          vx = -Math.abs(vx) * bounce;
          bounced = true;
        }

        if (y < minY) {
          y = minY;
          vy = Math.abs(vy) * bounce;
          bounced = true;
        } else if (y > maxY) {
          y = maxY;
          vy = -Math.abs(vy) * bounce;
          vx *= floorFriction;
          bounced = true;
          if (Math.abs(vy) < 95) vy = 0;
        }

        const nextPos = { x, y };
        posRef.current = nextPos;
        setPos(nextPos);
        setTilt(Math.max(-22, Math.min(22, vx * 0.028)));

        const onFloor = y >= maxY - 0.5;
        const settled = onFloor && Math.abs(vx) < 28 && Math.abs(vy) < 12;

        if (settled) {
          setFlying(false);
          setTilt(0);
          physicsRafRef.current = null;
          savePos(nextPos);
          if (bounced && speedMag > 450) {
            setBouncing(false);
            requestAnimationFrame(() => setBouncing(true));
            if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
            bounceTimerRef.current = setTimeout(() => setBouncing(false), 450);
          }
          return;
        }

        physicsRafRef.current = requestAnimationFrame(step);
      };

      physicsRafRef.current = requestAnimationFrame(step);
    },
    [effectiveReduced, savePos, signalCompanion, stopPhysics]
  );

  const triggerPetClick = () => {
    resetSleepTimer();
    if (!effectiveReduced) {
      setBouncing(false);
      requestAnimationFrame(() => setBouncing(true));
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
      bounceTimerRef.current = setTimeout(() => setBouncing(false), 560);

      const newHearts = [0, 1, 2].map((i) => {
        heartIdRef.current += 1;
        return {
          id: heartIdRef.current,
          left: 20 + i * 22 + Math.random() * 8,
          delay: i * 95,
        };
      });
      setHearts((prev) => [...prev, ...newHearts]);
      const clearId = setTimeout(() => {
        const ids = new Set(newHearts.map((h) => h.id));
        setHearts((prev) => prev.filter((h) => !ids.has(h.id)));
      }, 1250);
      heartTimersRef.current.push(clearId);
    }

    if (!panelOpen && (companionState === 'idle' || companionState === 'empty')) {
      const line = PURR_LINES[Math.floor(Math.random() * PURR_LINES.length)];
      signalCompanion('idle', line, 2400);
    }

    setPanelOpen((o) => !o);
  };

  const triggerPetClickRef = useRef(triggerPetClick);
  triggerPetClickRef.current = triggerPetClick;

  // Dedicated non-passive touch handlers so dragging/throwing works smoothly on phone screens
  // without the mobile browser hijacking the gesture as a page scroll.
  useEffect(() => {
    const el = btnRef.current;
    if (!el || !prefs.companionVisible) return undefined;

    const startTouch = (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      stopPhysics();
      resetSleepTimer();
      const now = performance.now();
      dragRef.current = {
        pointerId: 'touch',
        startClientX: t.clientX,
        startClientY: t.clientY,
        offsetX: t.clientX - posRef.current.x,
        offsetY: t.clientY - posRef.current.y,
        moved: false,
        samples: [{ x: t.clientX, y: t.clientY, t: now }],
      };
    };

    const moveTouch = (e) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== 'touch' || !e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const distMoved = Math.hypot(t.clientX - d.startClientX, t.clientY - d.startClientY);
      if (!d.moved && distMoved >= 6) {
        d.moved = true;
        setDragging(true);
        setPanelOpen(false);
      }
      if (!d.moved) return;
      // Prevent mobile page scroll / pull-to-refresh while dragging or flinging ForgeCat
      e.preventDefault();
      const next = clampPos(t.clientX - d.offsetX, t.clientY - d.offsetY);
      posRef.current = next;
      setPos(next);
      const now = performance.now();
      d.samples.push({ x: t.clientX, y: t.clientY, t: now });
      d.samples = d.samples.filter((s) => now - s.t <= 120);
      if (d.samples.length >= 2) {
        const first = d.samples[0];
        const dt = Math.max(0.016, (now - first.t) / 1000);
        const vx = (t.clientX - first.x) / dt;
        setTilt(Math.max(-22, Math.min(22, vx * 0.022)));
      }
    };

    const endTouch = () => {
      const d = dragRef.current;
      if (!d || d.pointerId !== 'touch') return;
      dragRef.current = null;
      setDragging(false);
      if (!d.moved) {
        triggerPetClickRef.current();
        return;
      }
      const now = performance.now();
      const recent = d.samples.filter((s) => now - s.t <= 140);
      if (recent.length >= 2) {
        const first = recent[0];
        const last = recent[recent.length - 1];
        const dt = Math.max(0.016, (last.t - first.t) / 1000);
        const vx = (last.x - first.x) / dt;
        const vy = (last.y - first.y) / dt;
        if (Math.hypot(vx, vy) > 160) {
          launchPhysics(vx, vy);
          return;
        }
      }
      setTilt(0);
      savePos(posRef.current);
    };

    el.addEventListener('touchstart', startTouch, { passive: true });
    el.addEventListener('touchmove', moveTouch, { passive: false });
    el.addEventListener('touchend', endTouch, { passive: true });
    el.addEventListener('touchcancel', endTouch, { passive: true });
    return () => {
      el.removeEventListener('touchstart', startTouch);
      el.removeEventListener('touchmove', moveTouch);
      el.removeEventListener('touchend', endTouch);
      el.removeEventListener('touchcancel', endTouch);
    };
  }, [prefs.companionVisible, stopPhysics, resetSleepTimer, savePos, launchPhysics]);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'touch') return; // handled by native touch listeners above
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stopPhysics();
    resetSleepTimer();

    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);

    const now = performance.now();
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      offsetX: e.clientX - posRef.current.x,
      offsetY: e.clientY - posRef.current.y,
      moved: false,
      samples: [{ x: e.clientX, y: e.clientY, t: now }],
    };
  };

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;

    const distMoved = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY);
    if (!d.moved && distMoved >= 6) {
      d.moved = true;
      setDragging(true);
      setPanelOpen(false);
    }

    if (!d.moved) return;
    const next = clampPos(e.clientX - d.offsetX, e.clientY - d.offsetY);
    posRef.current = next;
    setPos(next);

    const now = performance.now();
    d.samples.push({ x: e.clientX, y: e.clientY, t: now });
    // Keep only recent ~110ms for crisp throw velocity
    d.samples = d.samples.filter((s) => now - s.t <= 110);
    if (d.samples.length >= 2) {
      const first = d.samples[0];
      const dt = Math.max(0.016, (now - first.t) / 1000);
      const vx = (e.clientX - first.x) / dt;
      setTilt(Math.max(-20, Math.min(20, vx * 0.02)));
    }
  };

  const handlePointerUp = (e) => {
    if (e.pointerType === 'touch') return;
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    dragRef.current = null;
    setDragging(false);

    if (!d.moved) {
      triggerPetClick();
      return;
    }

    const now = performance.now();
    const recent = d.samples.filter((s) => now - s.t <= 120);
    if (recent.length >= 2) {
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = Math.max(0.016, (last.t - first.t) / 1000);
      const vx = (last.x - first.x) / dt;
      const vy = (last.y - first.y) / dt;
      if (Math.hypot(vx, vy) > 210) {
        launchPhysics(vx, vy);
        return;
      }
    }

    setTilt(0);
    savePos(posRef.current);
  };

  if (!prefs.companionVisible) {
    return (
      <button
        type="button"
        onClick={() => {
          const def = getDefaultPos();
          setPos(def);
          savePos(def);
          updatePrefs({ companionVisible: true });
        }}
        className="no-print fixed bottom-[112px] right-4 z-[55] flex items-center gap-1.5 border border-swiss-grid bg-swiss-white px-2.5 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-swiss-grey transition-colors hover:border-swiss-graphite hover:text-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkGrey dark:hover:border-swiss-darkInk dark:hover:text-white"
        aria-label="Show ForgeCat companion"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-swiss-red" />
        Cat
      </button>
    );
  }

  const effectiveState = sleeping && !isBusyState ? 'idle' : companionState;
  const stateMeta =
    sleeping && !isBusyState
      ? { label: 'Sleeping', dot: 'bg-swiss-grey' }
      : STATE_META[effectiveState] || STATE_META.idle;

  const isScanning = companionState === 'ocr';
  const isFocusing = companionState === 'evaluating';
  const isThinking = companionState === 'ai_insights';
  const isHappy = companionState === 'success';
  const isError = companionState === 'error';
  const isUpload = companionState === 'upload';
  const eyesClosed = (sleeping && !isBusyState) || blinking || isHappy;

  const lookX = isUpload ? -2.2 : isScanning ? 0 : pupil.x;
  const lookY = isUpload ? -0.5 : isFocusing ? 0.6 : pupil.y;

  // Smartly place popover/bubble on left or right and above or below based on viewport position
  const alignRight = typeof window === 'undefined' ? true : pos.x > window.innerWidth / 2 - CAT_W / 2;
  const placeBelow = pos.y < 180;

  return (
    <div
      ref={petRef}
      style={{
        position: 'fixed',
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${CAT_W}px`,
        height: `${CAT_H}px`,
        zIndex: 55,
        touchAction: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
      className="no-print select-none"
    >
      {/* Compact Swiss Controls Panel */}
      {panelOpen && (
        <div
          role="dialog"
          aria-label="ForgeCat companion controls"
          className={`absolute ${alignRight ? 'right-0' : 'left-0'} ${
            placeBelow ? 'top-[92px]' : 'bottom-[92px]'
          } w-60 border border-swiss-grid bg-swiss-white p-3.5 shadow-[0_14px_36px_-12px_rgba(0,0,0,0.2)] dark:border-swiss-darkGrid dark:bg-swiss-darkSurface ${
            effectiveReduced ? '' : 'mf-msg-enter'
          }`}
        >
          <div className="flex items-center justify-between border-b border-swiss-grid pb-2.5 dark:border-swiss-darkGrid">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${stateMeta.dot}`} />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-graphite dark:text-swiss-darkInk">
                ForgeCat · {stateMeta.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
              className="text-swiss-grey transition-colors hover:text-swiss-graphite dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="py-2 text-[11px] leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
            {companionMessage || 'Drag & throw me anywhere on screen, or click to chat.'}
          </p>

          <div className="border-t border-swiss-grid pt-2 dark:border-swiss-darkGrid">
            <MotionSettings compact />
          </div>
        </div>
      )}

      {/* Contextual Floating Speech Bubble */}
      {!panelOpen && !dragging && (
        <div
          className={`pointer-events-none absolute ${alignRight ? 'right-0' : 'left-0'} ${
            placeBelow ? 'top-[90px]' : 'bottom-[90px]'
          } w-max max-w-[224px]`}
        >
          <CompanionMessage
            message={companionMessage}
            state={companionState}
            onDismiss={clearCompanionMessage}
          />
        </div>
      )}

      {/* Floating Heart Particles on Click */}
      <div className="pointer-events-none absolute inset-x-0 bottom-16 h-20 overflow-visible">
        {hearts.map((h) => (
          <svg
            key={h.id}
            viewBox="0 0 24 24"
            className="mf-pet-heart absolute bottom-0 h-3.5 w-3.5 text-swiss-red"
            style={{ left: `${h.left}%`, animationDelay: `${h.delay}ms` }}
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        ))}
      </div>

      {/* Floating Zzz when Sleeping */}
      {sleeping && !isBusyState && !dragging && !flying && animateAmbient && (
        <div className="pointer-events-none absolute -top-3 right-1 flex flex-col items-center font-mono text-swiss-grey dark:text-swiss-darkGrey">
          <span className="mf-pet-zzz text-[11px] font-bold">Z</span>
          <span className="mf-pet-zzz -mt-1 ml-3 text-[9px]" style={{ animationDelay: '0.6s' }}>
            z
          </span>
          <span className="mf-pet-zzz -mt-1 -ml-2 text-[8px]" style={{ animationDelay: '1.2s' }}>
            z
          </span>
        </div>
      )}

      {/* Draggable & Throwable Minimalist Cat */}
      <button
        ref={btnRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-expanded={panelOpen}
        aria-label={`ForgeCat — ${stateMeta.label}. Click to pet or drag and throw.`}
        title="Click to pet · Drag & throw anywhere!"
        className={`relative border-0 bg-transparent p-0 focus-visible:outline-swiss-red ${
          dragging ? 'cursor-grabbing scale-[1.08]' : 'cursor-grab'
        } ${bouncing && !effectiveReduced && !dragging ? 'mf-pet-bounce' : ''}`}
        style={{
          touchAction: 'none',
          transform: `rotate(${tilt}deg)`,
          transition: dragging || flying ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <span
          className={`absolute right-1 top-2 h-2.5 w-2.5 rounded-full border-2 border-swiss-paper dark:border-swiss-darkCanvas ${stateMeta.dot} ${
            isBusyState && animateAmbient ? 'animate-pulse' : ''
          }`}
        />

        <svg
          width="90"
          height="86"
          viewBox="0 0 96 92"
          fill="none"
          className={`drop-shadow-[0_4px_10px_rgba(0,0,0,0.16)] ${
            sleeping && !isBusyState && !dragging && !flying ? 'translate-y-1 scale-y-95' : ''
          } ${
            isHappy && animateAmbient && !dragging && !flying
              ? 'mf-comp-celebrate'
              : isThinking && animateAmbient && !dragging && !flying
                ? 'mf-comp-think'
                : isError && animateAmbient && !dragging && !flying
                  ? 'mf-comp-concern'
                  : ''
          }`}
          style={{ transformOrigin: '48px 78px' }}
          aria-hidden="true"
        >
          <ellipse
            cx="48"
            cy="84"
            rx="28"
            ry="5"
            fill="#171717"
            fillOpacity={dragging || flying ? '0.05' : '0.14'}
          />

          <g
            className={sleeping && !isBusyState && !dragging && !flying ? '' : animateAmbient ? 'mf-pet-tail' : ''}
            style={{ transformOrigin: '66px 68px' }}
          >
            <path
              d="M66 68C79 68 85 57 81 47C79 42 74 44 75 49C77 56 72 62 66 62"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />
          </g>

          <g
            className={
              !animateAmbient || dragging || flying
                ? ''
                : sleeping && !isBusyState
                  ? 'mf-pet-breathe-slow'
                  : 'mf-pet-breathe'
            }
            style={{ transformOrigin: '48px 76px' }}
          >
            <path d="M27 36L24 14L40 26Z" className="fill-[#1F1F23] dark:fill-[#EAEAE6]" />
            <path d="M69 36L72 14L56 26Z" className="fill-[#1F1F23] dark:fill-[#EAEAE6]" />
            <path d="M29.5 32L27.5 19.5L36.5 27Z" fill="#E53935" fillOpacity="0.6" />
            <path d="M66.5 32L68.5 19.5L59.5 27Z" fill="#E53935" fillOpacity="0.6" />

            <ellipse cx="48" cy="64" rx="23" ry="19" className="fill-[#1F1F23] dark:fill-[#EAEAE6]" />
            <ellipse
              cx="48"
              cy="68"
              rx="11"
              ry="10"
              className="fill-[#FAFAF8] dark:fill-[#262626]"
              fillOpacity="0.92"
            />
            <ellipse cx="48" cy="40" rx="22" ry="19" className="fill-[#1F1F23] dark:fill-[#EAEAE6]" />

            <path
              d="M31 54.5C37 58.2 59 58.2 65 54.5"
              stroke={isHappy ? '#16845B' : isThinking || isUpload ? '#2457D6' : '#E53935'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="48" cy="59.5" r="3" fill="#FFBE0B" stroke="#171717" strokeWidth="1" />

            <ellipse
              cx="37"
              cy="80"
              rx="6.5"
              ry="4"
              className="fill-[#FAFAF8] dark:fill-[#262626]"
              stroke="#1F1F23"
              strokeWidth="1.2"
            />
            <ellipse
              cx="59"
              cy="80"
              rx="6.5"
              ry="4"
              className="fill-[#FAFAF8] dark:fill-[#262626]"
              stroke="#1F1F23"
              strokeWidth="1.2"
            />

            {eyesClosed && !dragging && !flying ? (
              <>
                <path
                  d="M35 40.5Q39 43.5 43 40.5"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  fill="none"
                  className={isHappy ? 'stroke-[#4DD09C]' : 'stroke-[#FAFAF8] dark:stroke-[#171717]'}
                />
                <path
                  d="M53 40.5Q57 43.5 61 40.5"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  fill="none"
                  className={isHappy ? 'stroke-[#4DD09C]' : 'stroke-[#FAFAF8] dark:stroke-[#171717]'}
                />
              </>
            ) : dragging || flying ? (
              /* Surprised wide eyes while grabbed or flying */
              <>
                <circle cx="39" cy="39.5" r="5.6" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="57" cy="39.5" r="5.6" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="39" cy="39.5" r="2.2" className="fill-[#171717] dark:fill-[#FAFAF8]" />
                <circle cx="57" cy="39.5" r="2.2" className="fill-[#171717] dark:fill-[#FAFAF8]" />
              </>
            ) : isScanning ? (
              <g className={animateAmbient ? 'mf-comp-scan-eyes' : ''}>
                <circle cx="39" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="57" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="39" cy="39.5" r="2.5" fill="#E53935" />
                <circle cx="57" cy="39.5" r="2.5" fill="#E53935" />
              </g>
            ) : isError ? (
              <>
                <circle cx="39" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="57" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="39" cy="40.5" r="2.2" fill="#D99016" />
                <circle cx="57" cy="40.5" r="2.2" fill="#D99016" />
              </>
            ) : (
              <>
                <circle cx="39" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="57" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle
                  cx={39 + lookX}
                  cy={39.5 + lookY}
                  r="2.4"
                  className="fill-[#171717] transition-all duration-75 dark:fill-[#FAFAF8]"
                />
                <circle
                  cx={57 + lookX}
                  cy={39.5 + lookY}
                  r="2.4"
                  className="fill-[#171717] transition-all duration-75 dark:fill-[#FAFAF8]"
                />
                <circle cx={38 + lookX * 0.6} cy={38.5 + lookY * 0.6} r="0.9" fill="#FFFFFF" />
                <circle cx={56 + lookX * 0.6} cy={38.5 + lookY * 0.6} r="0.9" fill="#FFFFFF" />
              </>
            )}

            <path d="M46 44.5L48 46.8L50 44.5Z" fill="#E53935" />
            {dragging || flying ? (
              <circle cx="48" cy="49" r="2" className="fill-[#E53935]" fillOpacity="0.85" />
            ) : (
              <path
                d="M44 48.2Q46 50.2 48 48.2Q50 50.2 52 48.2"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
                className="stroke-[#FAFAF8] dark:stroke-[#171717]"
              />
            )}

            <g strokeWidth="1.1" strokeLinecap="round" className="stroke-[#8C8C8C] dark:stroke-[#666666]">
              <path d="M22 41L31 42.5" />
              <path d="M21 46L31 45.5" />
              <path d="M74 41L65 42.5" />
              <path d="M75 46L65 45.5" />
            </g>
          </g>
        </svg>
      </button>
    </div>
  );
}
