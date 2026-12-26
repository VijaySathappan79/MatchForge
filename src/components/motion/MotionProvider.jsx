import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';

const PREFS_KEY = 'mf_motion_prefs_v1';

export const MOTION_TOKENS = {
  micro: 150,
  button: 180,
  component: 320,
  page: 420,
  splashMin: 1650,
  splashMax: 2400,
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeExit: 'cubic-bezier(0.4, 0, 1, 1)',
  spring: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
};

const DEFAULT_PREFS = {
  enabled: true,
  companionVisible: true,
  companionMuted: false,
};

const DEFAULT_MESSAGES = {
  empty: 'Ready to strengthen your resume?',
  idle: 'Standing by for your next check.',
  upload: "Let's examine your document.",
  ocr: 'Reading text layers carefully…',
  evaluating: 'Reviewing your resume signals…',
  success: 'Your evaluation is ready.',
  error: "Something needs attention. Let's fix it.",
  ai_insights: 'Cross-checking with AI insights…',
};

function readInitialPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      companionVisible:
        typeof parsed.companionVisible === 'boolean' ? parsed.companionVisible : true,
      companionMuted:
        typeof parsed.companionMuted === 'boolean' ? parsed.companionMuted : false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const MotionContext = createContext(null);

export function MotionProvider({ children }) {
  const [prefs, setPrefs] = useState(readInitialPrefs);
  const [prefersReduced, setPrefersReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [pageHidden, setPageHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  // Companion reactive state
  const [companionState, setCompanionState] = useState('empty');
  const [companionMessage, setCompanionMessage] = useState('');
  const [splashReplayKey, setSplashReplayKey] = useState(0);
  const resetTimerRef = useRef(null);

  // Track OS prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReduced(e.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Pause non-essential ambient animations when tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVis = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Persist user preferences and sync global html class
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota errors
    }
  }, [prefs]);

  const effectiveReduced = !prefs.enabled || prefersReduced;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('mf-motion-off', effectiveReduced);
    document.documentElement.classList.toggle('mf-tab-hidden', pageHidden);
  }, [effectiveReduced, pageHidden]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const updatePrefs = useCallback((partial) => {
    setPrefs((prev) => ({ ...prev, ...partial }));
  }, []);

  const signalCompanion = useCallback(
    (state, customMessage = '', revertAfterMs = 0) => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setCompanionState(state);
      const nextMsg =
        customMessage !== undefined && customMessage !== ''
          ? customMessage
          : DEFAULT_MESSAGES[state] || '';
      setCompanionMessage(nextMsg);

      if (revertAfterMs > 0) {
        resetTimerRef.current = setTimeout(() => {
          setCompanionState('idle');
          setCompanionMessage('');
        }, revertAfterMs);
      }
    },
    []
  );

  const clearCompanionMessage = useCallback(() => {
    setCompanionMessage('');
  }, []);

  const replaySplash = useCallback(() => {
    try {
      sessionStorage.removeItem('mf_splash_seen');
    } catch {
      // ignore
    }
    setSplashReplayKey((k) => k + 1);
  }, []);

  const value = useMemo(
    () => ({
      prefs,
      updatePrefs,
      prefersReduced,
      effectiveReduced,
      pageHidden,
      companionState,
      companionMessage,
      signalCompanion,
      clearCompanionMessage,
      splashReplayKey,
      replaySplash,
      tokens: MOTION_TOKENS,
    }),
    [
      prefs,
      updatePrefs,
      prefersReduced,
      effectiveReduced,
      pageHidden,
      companionState,
      companionMessage,
      signalCompanion,
      clearCompanionMessage,
      splashReplayKey,
      replaySplash,
    ]
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotion() {
  const ctx = useContext(MotionContext);
  if (!ctx) {
    return {
      prefs: DEFAULT_PREFS,
      updatePrefs: () => {},
      prefersReduced: false,
      effectiveReduced: false,
      pageHidden: false,
      companionState: 'idle',
      companionMessage: '',
      signalCompanion: () => {},
      clearCompanionMessage: () => {},
      splashReplayKey: 0,
      replaySplash: () => {},
      tokens: MOTION_TOKENS,
    };
  }
  return ctx;
}
