import React, { useState, useEffect, useRef, useCallback } from 'react';

const SPEECH_LINES = [
  'purr~',
  'mew!',
  'looks sharp!',
  'ready to forge',
  'nice resume!',
  'mrrp!',
];

export default function WebsitePet() {
  const [hidden, setHidden] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });
  const [speech, setSpeech] = useState('');
  const [hearts, setHearts] = useState([]);

  const containerRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const speechTimerRef = useRef(null);
  const bounceTimerRef = useRef(null);
  const heartIdRef = useRef(0);

  const resetSleepTimer = useCallback(() => {
    setSleeping(false);
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    sleepTimerRef.current = setTimeout(() => {
      setSleeping(true);
    }, 10000);
  }, []);

  // Cursor tracking + 10-second inactivity sleep state
  useEffect(() => {
    resetSleepTimer();

    const handleMouseMove = (e) => {
      resetSleepTimer();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(2.6, Math.hypot(dx, dy) / 70);
      setPupil({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('keydown', resetSleepTimer, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', resetSleepTimer);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [resetSleepTimer]);

  // Occasional random eye blinking when awake
  useEffect(() => {
    if (sleeping) return undefined;
    let blinkTimeout;
    let blinkEndTimeout;
    let active = true;
    const scheduleBlink = () => {
      if (!active) return;
      const wait = 2800 + Math.random() * 3400;
      blinkTimeout = setTimeout(() => {
        if (!active) return;
        setBlinking(true);
        blinkEndTimeout = setTimeout(() => {
          if (!active) return;
          setBlinking(false);
          scheduleBlink();
        }, 160);
      }, wait);
    };
    scheduleBlink();
    return () => {
      active = false;
      clearTimeout(blinkTimeout);
      clearTimeout(blinkEndTimeout);
    };
  }, [sleeping]);

  // Clear transient timers on unmount
  useEffect(() => {
    return () => {
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const handlePetClick = () => {
    resetSleepTimer();
    setBouncing(false);
    // force animation restart
    requestAnimationFrame(() => setBouncing(true));
    if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = setTimeout(() => setBouncing(false), 550);

    // Speech bubble
    const line = SPEECH_LINES[Math.floor(Math.random() * SPEECH_LINES.length)];
    setSpeech(line);
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(() => setSpeech(''), 2000);

    // Floating heart particles
    const newHearts = [0, 1, 2].map((i) => {
      heartIdRef.current += 1;
      return {
        id: heartIdRef.current,
        left: 22 + i * 20 + Math.random() * 10,
        delay: i * 90,
      };
    });
    setHearts((prev) => [...prev, ...newHearts]);
    setTimeout(() => {
      const ids = new Set(newHearts.map((h) => h.id));
      setHearts((prev) => prev.filter((h) => !ids.has(h.id)));
    }, 1250);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="no-print fixed bottom-28 right-5 z-[60] flex items-center gap-1.5 border border-swiss-graphite bg-swiss-white px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-swiss-graphite shadow-sm transition-colors hover:border-swiss-red hover:text-swiss-red dark:border-swiss-darkInk dark:bg-swiss-darkSurface dark:text-swiss-darkInk"
        aria-label="Show pet companion"
      >
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-swiss-red" />
        Pet
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ position: 'fixed', right: '22px', bottom: '112px', zIndex: 60 }}
      className="no-print group flex select-none flex-col items-end"
    >
      {/* Hide button on hover */}
      <button
        type="button"
        onClick={() => setHidden(true)}
        className="mb-1 border border-swiss-grid bg-swiss-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-swiss-grey opacity-0 transition-opacity hover:border-swiss-red hover:text-swiss-red group-hover:opacity-100 focus:opacity-100 dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkGrey"
        aria-label="Hide pet companion"
      >
        ×
      </button>

      {/* Speech Bubble */}
      {speech && (
        <div className="mf-pet-bubble pointer-events-none mb-1 border border-swiss-graphite bg-swiss-white px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.04em] text-swiss-graphite dark:border-swiss-darkInk dark:bg-swiss-darkSurface dark:text-swiss-darkInk">
          {speech}
        </div>
      )}

      {/* Floating Hearts */}
      <div className="pointer-events-none absolute inset-x-0 bottom-14 h-20 overflow-visible">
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

      {/* Floating Zzz when sleeping */}
      {sleeping && (
        <div className="pointer-events-none absolute -top-2 right-1 flex flex-col items-center font-mono text-swiss-grey dark:text-swiss-darkGrey">
          <span className="mf-pet-zzz text-[11px] font-bold">Z</span>
          <span className="mf-pet-zzz -mt-1 ml-3 text-[9px]" style={{ animationDelay: '0.6s' }}>
            z
          </span>
          <span className="mf-pet-zzz -mt-1 -ml-2 text-[8px]" style={{ animationDelay: '1.2s' }}>
            z
          </span>
        </div>
      )}

      {/* Interactive Minimalist SVG Cat */}
      <button
        type="button"
        onClick={handlePetClick}
        className={`group relative cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-swiss-red ${bouncing ? 'mf-pet-bounce' : ''
          }`}
        aria-label={sleeping ? 'Wake up ForgeCat' : 'Pet ForgeCat'}
        title={sleeping ? 'Zzz… click to wake up' : 'Click to pet'}
      >
        <svg
          width="94"
          height="90"
          viewBox="0 0 96 92"
          fill="none"
          className={`drop-shadow-[0_4px_10px_rgba(0,0,0,0.16)] transition-transform duration-300 ${sleeping ? 'translate-y-1 scale-y-95' : ''}`}
          aria-hidden="true"
        >
          {/* Soft grounded shadow */}
          <ellipse cx="48" cy="84" rx="28" ry="5" fill="#171717" fillOpacity="0.12" />

          {/* Wagging tail */}
          <g className={sleeping ? '' : 'mf-pet-tail'} style={{ transformOrigin: '66px 68px' }}>
            <path
              d="M66 68C79 68 85 57 81 47C79 42 74 44 75 49C77 56 72 62 66 62"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />
          </g>

          {/* Breathing body group */}
          <g className={sleeping ? 'mf-pet-breathe-slow' : 'mf-pet-breathe'} style={{ transformOrigin: '48px 76px' }}>
            {/* Ears */}
            <path
              d="M27 36L24 14L40 26Z"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />
            <path
              d="M69 36L72 14L56 26Z"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />
            {/* Inner ears */}
            <path d="M29.5 32L27.5 19.5L36.5 27Z" fill="#E53935" fillOpacity="0.55" />
            <path d="M66.5 32L68.5 19.5L59.5 27Z" fill="#E53935" fillOpacity="0.55" />

            {/* Rounded minimalist body */}
            <ellipse
              cx="48"
              cy="64"
              rx="23"
              ry="19"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />
            {/* Belly patch */}
            <ellipse
              cx="48"
              cy="68"
              rx="11"
              ry="10"
              className="fill-[#FAFAF8] dark:fill-[#262626]"
              fillOpacity="0.92"
            />

            {/* Head */}
            <ellipse
              cx="48"
              cy="40"
              rx="22"
              ry="19"
              className="fill-[#1F1F23] dark:fill-[#EAEAE6]"
            />

            {/* Swiss Red Collar + tag */}
            <path
              d="M31 54.5C37 58.2 59 58.2 65 54.5"
              stroke="#E53935"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="48" cy="59.5" r="3" fill="#FFBE0B" stroke="#171717" strokeWidth="1" />

            {/* Paws */}
            <ellipse cx="37" cy="80" rx="6.5" ry="4" className="fill-[#FAFAF8] dark:fill-[#262626]" stroke="#1F1F23" strokeWidth="1.2" />
            <ellipse cx="59" cy="80" rx="6.5" ry="4" className="fill-[#FAFAF8] dark:fill-[#262626]" stroke="#1F1F23" strokeWidth="1.2" />

            {/* Eyes */}
            {sleeping || blinking ? (
              <>
                <path
                  d="M35 40.5Q39 43.5 43 40.5"
                  stroke="#FAFAF8"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  className="stroke-[#FAFAF8] dark:stroke-[#171717]"
                />
                <path
                  d="M53 40.5Q57 43.5 61 40.5"
                  stroke="#FAFAF8"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  className="stroke-[#FAFAF8] dark:stroke-[#171717]"
                />
              </>
            ) : (
              <>
                <circle cx="39" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle cx="57" cy="39.5" r="5" className="fill-[#FAFAF8] dark:fill-[#171717]" />
                <circle
                  cx={39 + pupil.x}
                  cy={39.5 + pupil.y}
                  r="2.4"
                  className="fill-[#171717] transition-transform duration-75 dark:fill-[#FAFAF8]"
                />
                <circle
                  cx={57 + pupil.x}
                  cy={39.5 + pupil.y}
                  r="2.4"
                  className="fill-[#171717] transition-transform duration-75 dark:fill-[#FAFAF8]"
                />
                {/* Eye sparkle */}
                <circle cx={38 + pupil.x * 0.6} cy={38.5 + pupil.y * 0.6} r="0.9" fill="#FFFFFF" />
                <circle cx={56 + pupil.x * 0.6} cy={38.5 + pupil.y * 0.6} r="0.9" fill="#FFFFFF" />
              </>
            )}

            {/* Nose & gentle smile */}
            <path d="M46 44.5L48 46.8L50 44.5Z" fill="#E53935" />
            <path
              d="M44 48.2Q46 50.2 48 48.2Q50 50.2 52 48.2"
              strokeWidth="1.3"
              strokeLinecap="round"
              fill="none"
              className="stroke-[#FAFAF8] dark:stroke-[#171717]"
            />

            {/* Minimalist whiskers */}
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
