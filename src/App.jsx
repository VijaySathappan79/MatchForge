import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  ArrowUp,
  X,
  Loader2,
  Trash2,
  Settings2,
  Search,
  Sun,
  Moon,
  Mic,
  MicOff,
  Upload,
  Eye,
} from 'lucide-react';
import MatchCard from './components/MatchCard';
import Toast from './components/Toast';
import { MatchForgeLogo } from './components/BrandLogos';
import { useMotion } from './components/motion/MotionProvider';
import SplashScreen from './components/motion/SplashScreen';
import DocumentProcessingAnimation from './components/motion/DocumentProcessingAnimation';
import CompanionPet from './components/motion/CompanionPet';
import MotionSettings from './components/motion/MotionSettings';
import PageTransition from './components/motion/PageTransition';
import CosmicBackground from './components/motion/CosmicBackground';
import { checkHealth, runMatch } from './lib/api';
import {
  checkIsResumeBoolean,
  looksLikeResumeLocal,
  replyToGeneralChat,
} from './lib/aiProviders';
import { extractTextFromFile, OCR_LANGUAGES } from './lib/ocr';
import {
  ACCEPTED_EXTENSIONS,
  ATSEVAL_TARGET_ROLES,
  countWordsAndChars,
  deleteHistoryItem,
  formatBytes,
  getFileCategory,
  getHistoryItems,
  getSettings,
  SAMPLE_JD,
  SAMPLE_RESUME,
  saveHistoryItem,
  saveSettings,
  THEME_KEY,
  validateFile,
} from './lib/utils';

function groupHistoryByDate(items = []) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  const groups = { Today: [], Yesterday: [], Earlier: [] };
  for (const item of items) {
    const t = new Date(item.createdAt || 0).getTime();
    if (t >= todayStart) groups.Today.push(item);
    else if (t >= yesterdayStart) groups.Yesterday.push(item);
    else groups.Earlier.push(item);
  }
  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

export default function App() {
  const { signalCompanion } = useMotion();
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved !== null) return saved === 'dark';
      return false; // default to Swiss paper white
    } catch {
      return false;
    }
  });

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 && getHistoryItems().length > 0
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [settings, setSettings] = useState(() => getSettings());
  const [history, setHistory] = useState(() => getHistoryItems());
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [attachment, setAttachment] = useState(null);
  const [jdText, setJdText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [showRoleInput, setShowRoleInput] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [listening, setListening] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [apiStatus, setApiStatus] = useState({ state: 'checking', latencyMs: null });
  const [visitorCount, setVisitorCount] = useState(null);
  const [toasts, setToasts] = useState([]);

  const fileInputRef = useRef(null);
  const composerInputRef = useRef(null);
  const endRef = useRef(null);
  const recognitionRef = useRef(null);
  const dragCounterRef = useRef(0);
  const activeFileRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowRoleInput(false);
        if (window.innerWidth < 1024) setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('mf-theme-transition');
    root.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
    const timer = setTimeout(() => {
      root.classList.remove('mf-theme-transition');
    }, 480);
    return () => clearTimeout(timer);
  }, [darkMode]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    ({ type = 'info', title = '', message = '' }) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, message }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const refreshHealth = useCallback(async (urlOverride) => {
    setApiStatus({ state: 'checking', latencyMs: null });
    const res = await checkHealth(urlOverride);
    if (res.online) {
      setApiStatus({ state: 'online', latencyMs: res.latencyMs });
    } else {
      setApiStatus({ state: 'offline', latencyMs: null });
    }
  }, []);

  useEffect(() => {
    refreshHealth(settings.apiBaseUrl);
  }, [refreshHealth, settings.apiBaseUrl]);

  // Live visitor counter (increments once per session via CounterAPI, falls back to localStorage)
  useEffect(() => {
    let active = true;
    const countedKey = 'mf_visit_counted';
    const localKey = 'mf_local_visits';
    const alreadyCounted = (() => {
      try {
        return sessionStorage.getItem(countedKey) === '1';
      } catch {
        return false;
      }
    })();

    const endpoint = alreadyCounted
      ? 'https://api.counterapi.dev/v1/matchforge-vijay/visits'
      : 'https://api.counterapi.dev/v1/matchforge-vijay/visits/up';

    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('counter unavailable'))))
      .then((json) => {
        if (!active) return;
        const n = Number(json?.count);
        if (Number.isFinite(n) && n >= 0) {
          setVisitorCount(n);
          try {
            sessionStorage.setItem(countedKey, '1');
            localStorage.setItem(localKey, String(n));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        if (!active) return;
        try {
          const prev = Number(localStorage.getItem(localKey) || '0') || 0;
          const next = alreadyCounted ? Math.max(1, prev) : prev + 1;
          localStorage.setItem(localKey, String(next));
          sessionStorage.setItem(countedKey, '1');
          setVisitorCount(next);
        } catch {
          setVisitorCount(1);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, analyzing]);

  const filteredHistory = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        (item.fileName || '').toLowerCase().includes(q) ||
        (item.targetRole || '').toLowerCase().includes(q)
    );
  }, [history, sidebarSearch]);

  const groupedHistory = useMemo(() => groupHistoryByDate(filteredHistory), [filteredHistory]);

  const handleNewChat = () => {
    setActiveId(null);
    setMessages([]);
    activeFileRef.current = null;
    setAttachment(null);
    setJdText('');
    setTargetRole('');
    signalCompanion('empty', 'Ready to strengthen your resume?');
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleSelectHistory = (item) => {
    setActiveId(item.id);
    setMessages([
      {
        id: `u_${item.id}`,
        role: 'user',
        fileName: item.fileName,
        fileType: item.fileType,
        jdText: item.targetText || '',
        targetRole: item.targetRole || '',
      },
      {
        id: `a_${item.id}`,
        role: 'assistant',
        fileName: item.fileName,
        fileType: item.fileType || 'pdf',
        originalJd: item.targetText || '',
        originalRole: item.targetRole || '',
        extractedText: item.text || '',
        result: item.fullResult || {
          mode: item.mode || 'resume_only',
          overallScore: item.matchScore ?? null,
          projectedScore: item.matchResult?.projectedScore ?? null,
          matched: item.matchResult?.matched || [],
          partial: item.matchResult?.partial || [],
          missing: item.matchResult?.missing || [],
          breakdown: item.matchResult?.breakdown || [],
          recommendations: item.matchResult?.recommendations || [],
          provider: item.engine || 'saved',
          source: item.engine || 'saved',
        },
      },
    ]);
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleFilePicked = useCallback(
    async (file) => {
      if (!file) return;
      const check = validateFile(file);
      if (!check.valid) {
        signalCompanion('error', check.error, 4500);
        notify({ type: 'error', message: check.error });
        return;
      }

      const category = getFileCategory(file);
      activeFileRef.current = file;
      signalCompanion('ocr', 'Reading text layers carefully…');
      setAttachment({
        file,
        category,
        text: '',
        confidence: null,
        engine: '',
        status: 'extracting',
        progress: 5,
      });

      try {
        const res = await extractTextFromFile(file, {
          language: settings.ocrLanguage || 'eng',
          onProgress: ({ progress }) => {
            if (activeFileRef.current !== file) return;
            setAttachment((prev) => (prev && prev.file === file ? { ...prev, progress } : prev));
          },
        });

        if (activeFileRef.current !== file) return;
        setAttachment({
          file,
          category,
          text: res.text,
          confidence: res.confidence,
          engine: res.engine,
          status: 'ready',
          progress: 100,
          resumeCheck: {
            status: 'checking',
            isResume: null,
            method: '',
            provider: '',
            reason: 'Verifying document is a resume…',
          },
        });
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          setSidebarOpen(true);
        }

        // Ultra-lightweight boolean AI resume check (never blocks on failure)
        checkIsResumeBoolean(res.text).then((verdict) => {
          if (activeFileRef.current !== file) return;
          const nextStatus = verdict.isResume
            ? verdict.aiFailed
              ? 'bypassed'
              : 'verified'
            : 'rejected';
          setAttachment((prev) =>
            prev && prev.file === file
              ? {
                  ...prev,
                  resumeCheck: {
                    status: nextStatus,
                    ...verdict,
                  },
                }
              : prev
          );
          if (verdict.isResume) {
            signalCompanion('upload', "Resume verified. Ready to run.", 3800);
          } else {
            signalCompanion('error', "This doesn't look like a resume.", 5000);
            notify({
              type: 'warning',
              title: 'NOT A RESUME?',
              message: `${verdict.reason} Click "Analyze Anyway" to override.`,
            });
          }
        });

        notify({
          type: 'success',
          title: 'OCR COMPLETE',
          message: `${file.name} (${res.confidence}% confidence)`,
        });
      } catch (err) {
        if (activeFileRef.current !== file) return;
        activeFileRef.current = null;
        setAttachment(null);
        signalCompanion('error', "Something needs attention. Let's fix it.", 4500);
        notify({
          type: 'error',
          title: 'READ ERROR',
          message: err?.message || 'Could not read document.',
        });
      }
    },
    [settings.ocrLanguage, notify, signalCompanion]
  );

  // Ctrl+V clipboard image OCR
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const ext = blob.type.split('/')[1] || 'png';
            handleFilePicked(
              new File([blob], `clipboard-${Date.now()}.${ext}`, { type: blob.type })
            );
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFilePicked]);

  const handleToggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      notify({ type: 'warning', message: 'Voice dictation unsupported in this browser.' });
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setJdText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const executeAnalysis = async ({ resumeText, fileName, fileType, jd, role }) => {
    setAnalyzing(true);
    signalCompanion('evaluating', 'Reviewing your resume signals…');
    setMessages((prev) => [
      ...prev,
      {
        id: `u_${Date.now()}`,
        role: 'user',
        fileName: fileName || null,
        fileType: fileType || null,
        jdText: jd || '',
        targetRole: role || '',
      },
    ]);

    try {
      const res = await runMatch(resumeText, jd, {
        targetRole: role || null,
        locale: settings.locale || 'en',
        region: settings.region || 'IN',
        topNRecommendations: settings.topNRecommendations ?? 10,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          fileName: fileName || 'Document',
          fileType: fileType || 'pdf',
          originalJd: jd || '',
          originalRole: role || '',
          extractedText: resumeText,
          result: res,
        },
      ]);

      const saved = saveHistoryItem({
        fileName: role ? `${fileName || 'Resume'} · ${role}` : fileName || 'Resume Analysis',
        fileType: fileType || 'pdf',
        text: resumeText,
        targetText: jd,
        targetRole: role,
        matchScore: res.overallScore,
        mode: res.mode,
        engine: res.source,
        fullResult: res,
        matchResult: {
          overallScore: res.overallScore,
          projectedScore: res.projectedScore,
          matched: res.matched,
          partial: res.partial,
          missing: res.missing,
          breakdown: res.breakdown,
          recommendations: res.recommendations,
        },
      });
      setHistory(getHistoryItems());
      setActiveId(saved.id);
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        setSidebarOpen(true);
      }
      signalCompanion('success', 'Your evaluation is ready.', 4500);
    } catch (err) {
      signalCompanion('error', "Something needs attention. Let's fix it.", 4500);
      notify({ type: 'error', message: err?.message || 'Analysis failed.' });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSend = async (e, forceOverride = false) => {
    e?.preventDefault();
    if (analyzing) return;

    if (attachment?.status === 'extracting') {
      notify({ type: 'info', message: 'Still extracting OCR text...' });
      return;
    }

    if (!attachment?.text && !jdText.trim()) {
      notify({ type: 'warning', message: 'Attach a PDF, DOCX, or Image first.' });
      return;
    }

    // Warn before sending a document flagged as NOT a resume (always overridable!)
    if (!forceOverride && attachment?.resumeCheck?.status === 'rejected') {
      signalCompanion('error', "Confirm or click Analyze Anyway.", 4500);
      notify({
        type: 'warning',
        title: 'CONFIRM RESUME',
        message: 'Document was flagged as non-resume. Click "Analyze Anyway" to send to backend.',
      });
      return;
    }

    const trimmedText = jdText.trim();

    // If user typed a message/greeting/question/gibberish WITHOUT attaching a file,
    // check whether it actually looks like a pasted resume. If not, answer conversationally!
    if (!attachment?.text && trimmedText) {
      const looksLikeResume =
        trimmedText.length >= 180 && looksLikeResumeLocal(trimmedText).isResume;

      if (!looksLikeResume) {
        const userMsgId = `u_${Date.now()}`;
        const replyMsgId = `c_${Date.now() + 1}`;
        setJdText('');
        setMessages((prev) => [
          ...prev,
          { id: userMsgId, role: 'user_chat', text: trimmedText },
          { id: replyMsgId, role: 'chat_reply', text: '', loading: true },
        ]);
        signalCompanion('ai_insights', 'Thinking…');

        try {
          const reply = await replyToGeneralChat(trimmedText);
          setMessages((prev) =>
            prev.map((m) => (m.id === replyMsgId ? { ...m, text: reply, loading: false } : m))
          );
          signalCompanion('idle', '', 0);
        } catch {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === replyMsgId
                ? {
                    ...m,
                    text: 'Attach a PDF, DOCX, or image resume to analyze it, or ask me a question about ATS and resumes.',
                    loading: false,
                  }
                : m
            )
          );
          signalCompanion('idle', '', 0);
        }
        return;
      }
    }

    const resumeText = attachment?.text || trimmedText;
    const jd = attachment?.text ? trimmedText : '';
    const fileName = attachment?.file?.name || 'Pasted Resume';
    const fileType = attachment?.category || 'text';
    const role = targetRole.trim();

    activeFileRef.current = null;
    setAttachment(null);
    setJdText('');
    setTargetRole('');
    setShowRoleInput(false);

    await executeAnalysis({ resumeText, fileName, fileType, jd, role });
  };

  const handleTrySample = async () => {
    await executeAnalysis({
      resumeText: SAMPLE_RESUME,
      fileName: 'Arjun_Sharma_QA_Resume.pdf',
      fileType: 'pdf',
      jd: SAMPLE_JD,
      role: 'QA / Automation Engineer',
    });
  };

  const handleUpdateSetting = (partial) => {
    const next = saveSettings(partial);
    setSettings(next);
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        dragCounterRef.current += 1;
        if (!dragActive) setDragActive(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) setDragActive(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragCounterRef.current = 0;
        setDragActive(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) handleFilePicked(file);
      }}
      className="relative flex h-screen overflow-hidden bg-swiss-paper text-swiss-graphite transition-colors duration-150 dark:bg-swiss-darkCanvas dark:text-swiss-darkInk"
    >
      {/* Ambient Cosmic Background Wall */}
      <CosmicBackground darkMode={darkMode} />

      {/* Swiss Opening Splash Screen (plays once per session) */}
      <SplashScreen apiState={apiStatus.state} />

      {/* Swiss Full-Window Drop Overlay */}
      {dragActive && (
        <div className="mf-page-enter pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-swiss-paper/90 backdrop-blur-[2px] dark:bg-swiss-darkCanvas/90">
          <div className="border-2 border-swiss-red bg-swiss-white px-12 py-10 text-center transition-transform duration-200 dark:bg-swiss-darkSurface">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-swiss-red">
              Document Drop Zone
            </span>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
              Release to Extract
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey">
              PDF · DOCX · PNG · JPG · WEBP
            </p>
          </div>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Minimal Swiss Left Index Rail */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col border-r border-swiss-grid bg-swiss-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-swiss-darkGrid dark:bg-swiss-darkSurface lg:static ${
          sidebarOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-100'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-swiss-grid px-4 dark:border-swiss-darkGrid">
          <button type="button" onClick={handleNewChat} className="sw-btn-primary flex-1 py-1.5 text-[10px]">
            <Plus className="h-3.5 w-3.5" />
            New Evaluation
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="ml-2 p-1.5 text-swiss-grey transition-colors hover:text-swiss-graphite dark:text-swiss-darkGrey dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        {/* Hairline Search Input */}
        <div className="border-b border-swiss-grid px-4 py-2.5 dark:border-swiss-darkGrid">
          <div className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-swiss-grey dark:text-swiss-darkGrey" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Filter archive..."
              className="w-full bg-transparent text-xs text-swiss-graphite placeholder-swiss-grey focus:outline-none dark:text-swiss-darkInk dark:placeholder-swiss-darkGrey"
            />
          </div>
        </div>

        {/* Grouped Evaluation Archive */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {groupedHistory.length === 0 ? (
            <p className="px-2 py-6 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-swiss-grey dark:text-swiss-darkGrey">
              {sidebarSearch ? 'No Matches' : 'Archive Empty'}
            </p>
          ) : (
            groupedHistory.map(([label, items]) => (
              <div key={label} className="mb-5">
                <p className="sw-label mb-1.5 px-2">{label}</p>
                <div className="divide-y divide-swiss-grid/60 dark:divide-swiss-darkGrid">
                  {items.map((item, itemIdx) => {
                    const active = activeId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectHistory(item)}
                        style={{ animationDelay: `${Math.min(itemIdx, 8) * 32}ms` }}
                        className={`mf-stagger-item group relative flex cursor-pointer items-center justify-between gap-2 px-2 py-2.5 text-xs transition-colors ${active
                          ? 'bg-swiss-tint text-swiss-graphite dark:bg-swiss-darkTint dark:text-swiss-darkInk'
                          : 'text-swiss-grey hover:bg-swiss-tint/60 hover:text-swiss-graphite dark:text-swiss-darkGrey dark:hover:bg-swiss-darkTint/60 dark:hover:text-white'
                          }`}
                      >
                        {active && (
                          <span className="absolute bottom-0 left-0 top-0 w-[2px] bg-swiss-red" />
                        )}
                        <div className="min-w-0 flex-1 pl-1">
                          <p className={`truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                            {item.fileName || 'Untitled'}
                          </p>
                          {item.matchScore != null && (
                            <p className="mt-0.5 font-mono text-[10px] tabular-nums opacity-75">
                              {Math.round(item.matchScore)}/100
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = deleteHistoryItem(item.id);
                            setHistory(next);
                            if (activeId === item.id) handleNewChat();
                          }}
                          className="p-1 opacity-0 transition-opacity hover:text-swiss-red group-hover:opacity-100"
                          aria-label="Delete item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer: System Readiness & Config */}
        <div className="border-t border-swiss-grid p-3 dark:border-swiss-darkGrid">
          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            className="flex w-full items-center justify-between px-2 py-2 text-left transition-colors hover:bg-swiss-tint dark:hover:bg-swiss-darkTint"
          >
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
              <span
                className={`inline-block h-1.5 w-1.5 ${apiStatus.state === 'online'
                  ? 'bg-swiss-green'
                  : apiStatus.state === 'checking'
                    ? 'bg-swiss-grey'
                    : 'bg-swiss-amber'
                  }`}
              />
              {apiStatus.state === 'online'
                ? `API Online${apiStatus.latencyMs ? ` · ${apiStatus.latencyMs}ms` : ''}`
                : apiStatus.state === 'checking'
                  ? 'Checking'
                  : 'Local Mode'}
            </span>
            <Settings2 className="h-3.5 w-3.5 text-swiss-grey dark:text-swiss-darkGrey" />
          </button>

          {settingsOpen && (
            <div className="sw-tint mt-2 space-y-3 p-3 text-xs">
              <div>
                <label className="sw-label mb-1 block">API Endpoint</label>
                <input
                  type="url"
                  value={settings.apiBaseUrl}
                  onChange={(e) => handleUpdateSetting({ apiBaseUrl: e.target.value })}
                  onBlur={() => refreshHealth(settings.apiBaseUrl)}
                  className="w-full border border-swiss-grid bg-swiss-white px-2.5 py-1.5 font-mono text-[10px] text-swiss-graphite focus:border-swiss-red focus:outline-none dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk"
                />
              </div>
              <div>
                <label className="sw-label mb-1 block">OCR Language</label>
                <select
                  value={settings.ocrLanguage}
                  onChange={(e) => handleUpdateSetting({ ocrLanguage: e.target.value })}
                  className="w-full border border-swiss-grid bg-swiss-white px-2.5 py-1.5 font-mono text-[10px] text-swiss-graphite focus:border-swiss-red focus:outline-none dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk"
                >
                  {OCR_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="border-t border-swiss-grid pt-2 dark:border-swiss-darkGrid">
                <p className="sw-label mb-1.5">Motion &amp; Companion</p>
                <MotionSettings />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Swiss Minimal Header */}
        <header className="no-print flex h-14 shrink-0 items-center justify-between border-b border-swiss-grid bg-swiss-white/90 px-5 backdrop-blur-md dark:border-swiss-darkGrid dark:bg-swiss-darkSurface/85">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 text-swiss-grey transition-colors hover:text-swiss-graphite dark:text-swiss-darkGrey dark:hover:text-white"
                aria-label="Open sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <MatchForgeLogo size={26} className="shrink-0" />
              <span className="text-sm font-extrabold tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
                MatchForge
              </span>
            </div>
            <span className="hidden h-4 w-px bg-swiss-grid dark:bg-swiss-darkGrid sm:inline-block" />
            <span className="sw-label hidden sm:inline">Recruitment Intelligence</span>
          </div>

          <div className="flex items-center gap-2.5">
            {visitorCount !== null && (
              <div
                title="Total site visits"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-swiss-grid bg-swiss-tint/70 px-3 font-mono text-[10px] font-semibold tabular-nums text-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkTint dark:text-swiss-darkInk"
              >
                <Eye className="h-3 w-3 text-swiss-red" aria-hidden="true" />
                <span>{visitorCount.toLocaleString()}</span>
                <span className="hidden text-swiss-grey dark:text-swiss-darkGrey md:inline">
                  visits
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="sw-btn py-1.5 px-2.5 text-[10px]"
              aria-label="Toggle color theme"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Paper</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Carbon</span>
                </>
              )}
            </button>
            {messages.length > 0 && (
              <button type="button" onClick={handleNewChat} className="sw-btn py-1.5 px-2.5 text-[10px]">
                <Plus className="h-3 w-3" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable 12-Column Editorial Canvas */}
        <main className="flex-1 overflow-y-auto px-5 py-8 sm:px-8">
          <div className="mx-auto w-full max-w-6xl space-y-8">
            {messages.length === 0 && !analyzing ? (
              <PageTransition transitionKey="landing" className="space-y-10 py-4">
                {attachment?.status === 'extracting' && (
                  <DocumentProcessingAnimation
                    mode="extracting"
                    fileName={attachment.file?.name}
                    category={attachment.category}
                    progress={attachment.progress}
                  />
                )}
                <section className="grid grid-cols-1 gap-8 border-b border-swiss-grid pb-12 dark:border-swiss-darkGrid lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-8">
                    <div className="mb-5 flex items-center gap-3">
                      <span className="sw-index">00</span>
                      <span className="sw-label">Document Analytics &amp; Seven-Axis Evaluation</span>
                    </div>
                    <h1 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.035em] text-swiss-graphite dark:text-swiss-darkInk sm:text-6xl lg:text-[68px]">
                      Precision resume
                      <br />
                      analysis<span className="text-swiss-red">.</span>
                    </h1>
                    <p className="mt-6 max-w-xl text-sm leading-relaxed text-swiss-grey dark:text-swiss-darkGrey sm:text-[15px]">
                      Extract structured text from PDF, DOCX, or image scans using coordinate-aware OCR. Evaluate evidence across seven weighted dimensions, inspect role recommendations, and cross-check with five free-tier AI models.
                    </p>
                  </div>

                  {/* Geometric Swiss Drop Zone with Corner Crosshair Marks */}
                  <div className="lg:col-span-4">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="group relative flex w-full flex-col justify-between border border-dashed border-swiss-graphite/40 bg-swiss-white p-6 text-left transition-colors hover:border-swiss-red dark:border-swiss-darkGrey/50 dark:bg-swiss-darkSurface dark:hover:border-swiss-red"
                    >
                      <span className="pointer-events-none absolute -left-[5px] -top-[8px] font-mono text-[11px] text-swiss-grey/70 dark:text-swiss-darkGrey">+</span>
                      <span className="pointer-events-none absolute -right-[5px] -top-[8px] font-mono text-[11px] text-swiss-grey/70 dark:text-swiss-darkGrey">+</span>
                      <span className="pointer-events-none absolute -bottom-[8px] -left-[5px] font-mono text-[11px] text-swiss-grey/70 dark:text-swiss-darkGrey">+</span>
                      <span className="pointer-events-none absolute -bottom-[8px] -right-[5px] font-mono text-[11px] text-swiss-grey/70 dark:text-swiss-darkGrey">+</span>

                      <div className="flex items-center justify-between">
                        <span className="sw-label text-swiss-red">Drop Zone</span>
                        <Upload className="h-4 w-4 text-swiss-graphite transition-colors group-hover:text-swiss-red dark:text-swiss-darkInk" />
                      </div>
                      <p className="mt-6 text-base font-bold tracking-tight text-swiss-graphite dark:text-swiss-darkInk">
                        Upload Resume or Scan
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-swiss-grey dark:text-swiss-darkGrey">
                        <span className="border border-swiss-grid px-1.5 py-0.5 dark:border-swiss-darkGrid">PDF</span>
                        <span className="border border-swiss-grid px-1.5 py-0.5 dark:border-swiss-darkGrid">DOCX</span>
                        <span className="border border-swiss-grid px-1.5 py-0.5 dark:border-swiss-darkGrid">PNG/JPG/WEBP</span>
                      </div>
                      <p className="mt-2 font-mono text-[10px] text-swiss-grey dark:text-swiss-darkGrey">
                        Max 10 MB · Paste Ctrl+V for OCR
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={handleTrySample}
                      className="sw-btn-primary mt-3 h-10 w-full justify-between px-5"
                    >
                      <span>Run Sample Evaluation</span>
                      <span className="font-mono text-[10px] opacity-80">→</span>
                    </button>
                  </div>
                </section>

                {/* Mathematical 12-Column Specification Strip */}
                <section className="grid grid-cols-1 gap-8 md:grid-cols-12">
                  <div className="border-t border-swiss-graphite pt-4 dark:border-swiss-darkInk md:col-span-4">
                    <span className="sw-index">01</span>
                    <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                      {String(history.length).padStart(2, '0')}
                    </p>
                    <p className="sw-label mt-1">Archived Evaluations</p>
                    <p className="mt-2 text-xs leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
                      Stored locally with full 7-axis ledgers and transcript recovery.
                    </p>
                  </div>

                  <div className="border-t border-swiss-grid pt-4 dark:border-swiss-darkGrid md:col-span-4">
                    <span className="sw-index">02</span>
                    <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-swiss-graphite dark:text-swiss-darkInk">
                      07
                    </p>
                    <p className="sw-label mt-1">Scoring Dimensions</p>
                    <p className="mt-2 text-xs leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
                      Calibrated rubric covering skill depth, impact, consistency, structure, hygiene, contacts, and role fit.
                    </p>
                  </div>

                  <div className="border-t border-swiss-grid pt-4 dark:border-swiss-darkGrid md:col-span-4">
                    <span className="sw-index">03</span>
                    <p
                      className={`mt-3 font-mono text-3xl font-bold uppercase tracking-tight ${apiStatus.state === 'online'
                        ? 'text-swiss-green dark:text-[#4DD09C]'
                        : 'text-swiss-amber dark:text-[#F0AF3A]'
                        }`}
                    >
                      {apiStatus.state === 'online'
                        ? 'LIVE'
                        : apiStatus.state === 'checking'
                          ? 'SYNC'
                          : 'LOCAL'}
                    </p>
                    <p className="sw-label mt-1">ATSEval Engine Status</p>
                    <p className="mt-2 text-xs leading-relaxed text-swiss-grey dark:text-swiss-darkGrey">
                      Connected to ATSEval with five distinct zero-cost AI insight engines.
                    </p>
                  </div>
                </section>
              </PageTransition>
            ) : (
              <>
                {messages.map((msg) =>
                  msg.role === 'user_chat' ? (
                    <div key={msg.id} className="grid grid-cols-1 md:grid-cols-12">
                      <div className="sw-tint border-l-[3px] border-l-swiss-graphite p-4 dark:border-l-swiss-darkInk md:col-span-7 md:col-start-6">
                        <span className="sw-label">Message</span>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                          {msg.text}
                        </p>
                      </div>
                    </div>
                  ) : msg.role === 'chat_reply' ? (
                    <div key={msg.id} className="animate-swiss-enter grid grid-cols-1 md:grid-cols-12">
                      <div className="sw-surface border-l-[3px] border-l-swiss-red p-4 sm:p-5 md:col-span-8">
                        <div className="mb-2 flex items-center gap-2">
                          <MatchForgeLogo size={18} className="shrink-0" />
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-swiss-graphite dark:text-swiss-darkInk">
                            MatchForge Assistant
                          </span>
                        </div>
                        {msg.loading ? (
                          <div className="flex items-center gap-2 text-xs text-swiss-grey dark:text-swiss-darkGrey">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-swiss-red" />
                            <span>Thinking…</span>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-swiss-graphite dark:text-swiss-darkInk">
                            {msg.text}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : msg.role === 'user' ? (
                    <div key={msg.id} className="grid grid-cols-1 md:grid-cols-12">
                      <div className="sw-tint border-l-[3px] border-l-swiss-graphite p-4 dark:border-l-swiss-darkInk md:col-span-8 md:col-start-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="sw-label">Input Document</span>
                          {msg.targetRole && (
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-swiss-cobalt">
                              {msg.targetRole}
                            </span>
                          )}
                        </div>
                        {msg.fileName && (
                          <p className="mt-1.5 text-sm font-bold text-swiss-graphite dark:text-swiss-darkInk">
                            {msg.fileName}
                          </p>
                        )}
                        {msg.jdText && (
                          <p className="mt-2 whitespace-pre-wrap border-t border-swiss-grid pt-2 text-xs leading-relaxed text-swiss-grey dark:border-swiss-darkGrid dark:text-swiss-darkGrey">
                            {msg.jdText}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="animate-swiss-enter">
                      <MatchCard
                        cardKey={msg.id}
                        result={msg.result}
                        fileName={msg.fileName}
                        extractedText={msg.extractedText}
                        jdText={msg.originalJd || ''}
                        onNotify={notify}
                        onAttachForJd={() => {
                          activeFileRef.current = null;
                          setAttachment({
                            file: {
                              name: msg.fileName || 'Resume.pdf',
                              size: msg.extractedText?.length || 0,
                            },
                            category: msg.fileType || 'pdf',
                            text: msg.extractedText || '',
                            confidence: 100,
                            engine: 'loaded',
                            status: 'ready',
                            progress: 100,
                          });
                          if (msg.originalRole) setTargetRole(msg.originalRole);
                          setTimeout(() => composerInputRef.current?.focus(), 60);
                          notify({
                            type: 'info',
                            message: 'Resume loaded. Paste a Job Description and click Run.',
                          });
                        }}
                        onRerun={() =>
                          executeAnalysis({
                            resumeText: msg.extractedText,
                            fileName: msg.fileName,
                            fileType: msg.fileType || 'pdf',
                            jd: msg.originalJd || '',
                            role: msg.originalRole || '',
                          })
                        }
                      />
                    </div>
                  )
                )}

                {attachment?.status === 'extracting' && !analyzing && (
                  <DocumentProcessingAnimation
                    mode="extracting"
                    fileName={attachment.file?.name}
                    category={attachment.category}
                    progress={attachment.progress}
                  />
                )}

                {analyzing && <DocumentProcessingAnimation mode="analyzing" />}
              </>
            )}
            <div ref={endRef} />
          </div>
        </main>

        {/* Precision Architectural Bottom-Docked Rectangular Chat Bar */}
        <div className="no-print shrink-0 border-t border-swiss-grid bg-[#F8F6F1]/95 px-5 py-4 backdrop-blur-md dark:border-[#2E2E32] dark:bg-[#161618]/95 sm:px-8">
          <form onSubmit={handleSend} className="mx-auto w-full max-w-6xl space-y-2.5">
            {attachment && (
              <div className="sw-tint max-w-full">
                <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {attachment.status === 'extracting' ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-swiss-red" />
                    ) : (
                      <span className="inline-block h-2 w-2 shrink-0 bg-swiss-green" />
                    )}
                    <span className="border border-swiss-grid bg-swiss-white px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-swiss-graphite dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkInk">
                      {attachment.category}
                    </span>
                    <span className="truncate font-semibold text-swiss-graphite dark:text-swiss-darkInk">
                      {attachment.file.name}
                    </span>
                    {attachment.resumeCheck?.status === 'checking' && (
                      <span className="inline-flex shrink-0 items-center gap-1 border border-swiss-grid bg-swiss-white px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-swiss-grey dark:border-swiss-darkGrid dark:bg-swiss-darkSurface dark:text-swiss-darkGrey">
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        Checking
                      </span>
                    )}
                    {attachment.resumeCheck?.status === 'verified' && (
                      <span className="shrink-0 border border-swiss-green/40 bg-swiss-green/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-swiss-green dark:text-[#4DD09C]">
                        ✓ Resume
                      </span>
                    )}
                    {attachment.resumeCheck?.status === 'bypassed' && (
                      <span className="shrink-0 border border-swiss-cobalt/35 bg-swiss-cobalt/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-swiss-cobalt">
                        Local OK
                      </span>
                    )}
                    {attachment.resumeCheck?.status === 'rejected' && (
                      <span className="shrink-0 border border-swiss-amber/50 bg-swiss-amber/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-swiss-amber dark:text-[#F0AF3A]">
                        Not Resume?
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] tabular-nums text-swiss-grey dark:text-swiss-darkGrey">
                      {attachment.status === 'extracting'
                        ? `OCR ${attachment.progress}%`
                        : `${formatBytes(attachment.file.size)} · ${countWordsAndChars(attachment.text).words}w · ${attachment.confidence}% conf`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        activeFileRef.current = null;
                        setAttachment(null);
                      }}
                      className="text-swiss-grey hover:text-swiss-red dark:text-swiss-darkGrey"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {attachment.status === 'extracting' && (
                  <div className="h-[2px] w-full bg-swiss-grid dark:bg-swiss-darkGrid">
                    <div
                      className="h-full bg-swiss-red transition-all duration-200"
                      style={{ width: `${Math.max(5, Math.min(100, attachment.progress))}%` }}
                    />
                  </div>
                )}
                {attachment.resumeCheck?.status === 'rejected' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-swiss-amber/35 bg-swiss-amber/10 px-3 py-2 text-[11px]">
                    <span className="text-swiss-graphite dark:text-swiss-darkInk">
                      <strong className="mr-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-swiss-amber dark:text-[#F0AF3A]">
                        Flagged:
                      </strong>
                      {attachment.resumeCheck.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSend(null, true)}
                      disabled={analyzing}
                      className="border border-swiss-graphite bg-swiss-graphite px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-white transition-colors hover:border-swiss-red hover:bg-swiss-red dark:border-swiss-darkInk dark:bg-swiss-darkInk dark:text-swiss-darkCanvas"
                    >
                      Analyze Anyway →
                    </button>
                  </div>
                )}
              </div>
            )}

            {showRoleInput && (
              <div className="flex items-center gap-2">
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="sw-tint w-full max-w-md cursor-pointer px-3 py-2 font-mono text-[11px] font-medium text-swiss-graphite focus:border-swiss-red focus:outline-none dark:text-swiss-darkInk"
                  aria-label="Target role"
                >
                  <option value="">Auto-detect role (Recommended)</option>
                  {ATSEVAL_TARGET_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                {targetRole && (
                  <button
                    type="button"
                    onClick={() => setTargetRole('')}
                    className="sw-btn p-2"
                    title="Clear role"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="sw-tint flex-1 px-3.5 py-2.5 focus-within:border-swiss-red">
                <textarea
                  ref={composerInputRef}
                  rows={2}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={
                    attachment
                      ? 'Optional: paste a Job Description to score alignment...'
                      : 'Attach PDF, DOCX, or Image — or paste text / Ctrl+V screenshot...'
                  }
                  className="max-h-32 w-full resize-none bg-transparent text-xs leading-relaxed text-swiss-graphite placeholder-swiss-grey focus:outline-none dark:text-swiss-darkInk dark:placeholder-swiss-darkGrey"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_EXTENSIONS.join(',')}
                className="hidden"
                onChange={(e) => {
                  handleFilePicked(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="sw-btn h-9"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Attach
                </button>
                <button
                  type="button"
                  onClick={() => setShowRoleInput((s) => !s)}
                  className={`sw-btn h-9 ${
                    showRoleInput || targetRole
                      ? 'border-swiss-graphite bg-swiss-tint dark:border-swiss-darkInk dark:bg-swiss-darkTint'
                      : ''
                  }`}
                >
                  {targetRole || 'Role'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`sw-btn h-9 w-9 p-0 ${listening ? 'border-swiss-red text-swiss-red' : ''}`}
                  title={listening ? 'Stop dictation' : 'Voice dictation'}
                  aria-label={listening ? 'Stop dictation' : 'Voice dictation'}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="submit"
                  disabled={analyzing || (!attachment?.text && !jdText.trim())}
                  className="sw-btn-red h-9 px-5"
                  aria-label="Run evaluation"
                >
                  {analyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      Run
                      <ArrowUp className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <CompanionPet />
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
