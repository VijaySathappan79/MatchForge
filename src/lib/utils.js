export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.png', '.jpg', '.jpeg', '.webp'];

export const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
];

export const HISTORY_KEY = 'matchforge_history_v1';
export const SETTINGS_KEY = 'matchforge_settings_v1';
export const THEME_KEY = 'matchforge_theme';
export const DRAFT_KEY = 'matchforge_draft_v1';

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://atseval.onrender.com';

// Canonical role names verified directly against live ATSEval v3.0.0 (KB-v1.0 benchmarks)
export const ATSEVAL_TARGET_ROLES = [
  'Backend Software Engineer',
  'Frontend Developer',
  'Full-Stack Engineer',
  'DevOps / Cloud Engineer',
  'QA / Automation Engineer',
  'Security Engineer',
  'Mobile Developer',
  'Systems Engineer',
];

export const DEFAULT_SETTINGS = {
  apiBaseUrl: DEFAULT_API_BASE_URL,
  ocrEngine: 'client', // 'client' | 'backend'
  ocrLanguage: 'eng',
  locale: 'en',
  region: 'IN',
  topNRecommendations: 10,
};

export const SAMPLE_RESUME = `Arjun Sharma
Bengaluru, India | +91 98765 43210 | arjun.sharma@email.com | linkedin.com/in/arjunsharma | github.com/arjunqa

SUMMARY
QA Automation Engineer with 3+ years of experience designing scalable UI, API, and CI/CD test automation frameworks for enterprise SaaS platforms.

SKILLS
Java, Selenium, TestNG, RestAssured, Postman, Jenkins, Git, SQL, Maven, Agile, Jira, Python

EXPERIENCE
QA Test Engineer | TechNova Solutions | July 2023 - Present
- Built a modular Selenium + TestNG framework cutting regression execution time by 45%.
- Automated 120+ REST API test suites using Postman and RestAssured, reducing production defects by 30%.
- Integrated automated smoke tests into Jenkins CI pipelines running on every pull request.

Junior QA Engineer | CloudScale Labs | June 2021 - June 2023
- Executed manual and automated testing across 4 microservices handling 50k+ daily requests.
- Wrote complex SQL validation queries to verify billing and analytics pipeline accuracy.

PROJECTS
API Contract Validator | Java, Postman, GitHub Actions
- Created a lightweight schema validation harness that flagged breaking API changes before staging releases.

EDUCATION
B.E. Computer Science | R.V. College of Engineering | May 2021 | CGPA: 8.4/10`;

export const SAMPLE_JD = `Seeking a Senior QA Automation Engineer to lead quality engineering for our cloud platform.

Required Skills & Qualifications:
- 3+ years of experience in test automation with Java and Selenium
- Strong expertise in API testing with Postman or RestAssured
- Hands-on experience with CI/CD pipelines using Jenkins
- Containerization experience with Docker and Kubernetes
- Solid SQL knowledge and Git version control

Preferred:
- Experience with Playwright or Cypress
- Performance testing using JMeter or k6
- Cloud experience on AWS or GCP`;

export function getFileExtension(filename = '') {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function getFileCategory(file) {
  const name = typeof file === 'string' ? file : file?.name || '';
  const type = typeof file === 'string' ? '' : file?.type || '';
  const ext = getFileExtension(name);
  if (ext === '.pdf' || type === 'application/pdf') return 'pdf';
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || type.startsWith('image/')) return 'image';
  if (ext === '.docx' || type.includes('wordprocessingml')) return 'docx';
  return 'other';
}

export function validateFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  const ext = getFileExtension(file.name);
  const mimeOk = file.type && ACCEPTED_MIME_TYPES.includes(file.type);
  const extOk = ACCEPTED_EXTENSIONS.includes(ext);

  if (!extOk && !mimeOk) {
    return {
      valid: false,
      error: `Unsupported file type "${ext || file.type || 'unknown'}". Accepted: ${ACCEPTED_EXTENSIONS.join(', ')}.`,
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" is ${formatBytes(file.size)}. Maximum allowed size is 10 MB.`,
    };
  }
  if (file.size === 0) {
    return { valid: false, error: `File "${file.name}" is empty.` };
  }
  return { valid: true, error: null };
}

export function formatBytes(bytes = 0, decimals = 1) {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function countWordsAndChars(text = '') {
  const trimmed = text.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: text.length,
    lines: text ? text.split(/\r?\n/).length : 0,
  };
}

export function downloadText(content, filename = 'matchforge-extract.txt') {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJson(data, filename = 'matchforge-report.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partial) {
  const next = { ...getSettings(), ...partial };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function getHistoryItems() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryItem(item) {
  const items = getHistoryItems();
  const id = item.id || `mf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry = {
    ...item,
    id,
    createdAt: item.createdAt || new Date().toISOString(),
  };
  const idx = items.findIndex((x) => x.id === id);
  if (idx >= 0) {
    items[idx] = { ...items[idx], ...entry, updatedAt: new Date().toISOString() };
  } else {
    items.unshift(entry);
  }
  const capped = items.slice(0, 60);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(capped));
  } catch {
    // Quota recovery: shrink list and omit bulky raw copies if needed
    try {
      const compact = capped.slice(0, 25).map((x) => {
        if (!x.fullResult?.raw) return x;
        const { raw: _raw, ...slimResult } = x.fullResult;
        return { ...x, fullResult: slimResult };
      });
      localStorage.setItem(HISTORY_KEY, JSON.stringify(compact));
    } catch {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(capped.slice(0, 10).map(({ text: _t, fullResult: _fr, ...rest }) => rest)));
      } catch {
        // ignore if storage is completely blocked
      }
    }
  }
  return entry;
}

export function deleteHistoryItem(id) {
  const next = getHistoryItems().filter((x) => x.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearHistoryItems() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function saveDraft(draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function getDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getScoreTone(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return {
      text: 'text-swiss-grey dark:text-swiss-darkGrey',
      bg: 'bg-swiss-tint dark:bg-swiss-darkTint',
      stroke: '#737373',
      bar: 'bg-swiss-grey',
      badge: 'border border-swiss-grid bg-swiss-tint text-swiss-grey dark:border-swiss-darkGrid dark:bg-swiss-darkTint dark:text-swiss-darkGrey',
      label: 'NOT SCORED',
    };
  }
  const n = Number(score);
  if (n >= 75) {
    return {
      text: 'text-swiss-green dark:text-[#34B883]',
      bg: 'bg-swiss-green/10',
      stroke: '#16845B',
      bar: 'bg-swiss-green',
      badge: 'border border-swiss-green/40 bg-swiss-green/10 text-swiss-green dark:text-[#4DD09C]',
      label: 'STRONG',
    };
  }
  if (n >= 50) {
    return {
      text: 'text-swiss-amber dark:text-[#F0AF3A]',
      bg: 'bg-swiss-amber/10',
      stroke: '#D99016',
      bar: 'bg-swiss-amber',
      badge: 'border border-swiss-amber/40 bg-swiss-amber/10 text-[#A86B0A] dark:text-[#F0AF3A]',
      label: 'MODERATE',
    };
  }
  return {
    text: 'text-swiss-red dark:text-[#F26B68]',
    bg: 'bg-swiss-red/10',
    stroke: '#E53935',
    bar: 'bg-swiss-red',
    badge: 'border border-swiss-red/40 bg-swiss-red/10 text-swiss-red dark:text-[#F26B68]',
    label: 'LOW',
  };
}
