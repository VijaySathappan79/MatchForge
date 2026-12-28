export const AI_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Gemini',
    company: 'Google AI Studio',
    lens: 'Editorial Recruiter',
    watermark: 'GEMINI',
    model: 'gemini-3.5-flash-lite',
    envName: 'VITE_GEMINI_API_KEY',
    envKey: import.meta.env.VITE_GEMINI_API_KEY || '',
    accentBg: 'bg-[#2457D6]',
    accentText: 'text-[#2457D6]',
    accentHex: '#2457D6',
  },
  {
    id: 'groq',
    name: 'GPT-OSS',
    company: 'Groq · 120B',
    lens: 'Hiring Scorecard',
    watermark: 'GPT-OSS',
    model: 'openai/gpt-oss-120b',
    envName: 'VITE_GROQ_API_KEY',
    envKey: import.meta.env.VITE_GROQ_API_KEY || '',
    accentBg: 'bg-[#10A37F]',
    accentText: 'text-[#10A37F]',
    accentHex: '#10A37F',
    openAiCompatUrl: 'https://api.groq.com/openai/v1/chat/completions',
  },
  {
    id: 'qwen',
    name: 'Qwen 3.8',
    company: 'Groq · 27B',
    lens: 'Tech Stack Matrix',
    watermark: 'QWEN 3.8',
    model: 'qwen/qwen3.8-27b',
    envName: 'VITE_GROQ_API_KEY',
    envKey: import.meta.env.VITE_GROQ_API_KEY || '',
    accentBg: 'bg-[#5B4FE9]',
    accentText: 'text-[#5B4FE9]',
    accentHex: '#5B4FE9',
    openAiCompatUrl: 'https://api.groq.com/openai/v1/chat/completions',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    company: 'Auto Router Free',
    lens: 'Strategy Roadmap',
    watermark: 'OPENROUTER',
    model: 'openrouter/free',
    envName: 'VITE_OPENROUTER_API_KEY',
    envKey: import.meta.env.VITE_OPENROUTER_API_KEY || '',
    accentBg: 'bg-[#0EA5E9]',
    accentText: 'text-[#0EA5E9]',
    accentHex: '#0EA5E9',
    openAiCompatUrl: 'https://openrouter.ai/api/v1/chat/completions',
    extraHeaders: {
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
      'X-Title': 'MatchForge',
    },
  },
  {
    id: 'nvidia',
    name: 'NVIDIA',
    company: 'Nemotron · 120B',
    lens: 'Forensic Claim Audit',
    watermark: 'NVIDIA NIM',
    model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    envName: 'VITE_NVIDIA_API_KEY',
    envKey: import.meta.env.VITE_NVIDIA_API_KEY || '',
    accentBg: 'bg-[#76B900]',
    accentText: 'text-[#5A8F00] dark:text-[#76B900]',
    accentHex: '#76B900',
    openAiCompatUrl: '/nvidia-proxy/v1/chat/completions',
  },
];

function buildPromptForProvider({ providerId, resumeText, result, jdText }) {
  const snippet = String(resumeText || '').slice(0, 12000);
  const jdSnippet = jdText ? String(jdText).slice(0, 3000) : '';
  const scoreLine =
    result?.overallScore != null ? `${Math.round(result.overallScore)}%` : 'N/A';

  const contextBlock = `ATSEval baseline ATS score: ${scoreLine} | Mode: ${result?.mode || 'resume_only'}
SCORING POLICY: Evaluate ATS compatibility, parseability, section structure, keyword/skill indexing, project corroboration, and measurable impact signals. Do NOT score primarily on years of experience or penalize students/early-career candidates for limited tenure.
${jdSnippet ? `\nTARGET JOB DESCRIPTION:\n${jdSnippet}\n` : ''}
RESUME TEXT:
${snippet}`;

  if (providerId === 'gemini') {
    return {
      system:
        'You are a Senior Editorial Recruiter who crafts human, warm, narrative-driven candidate assessments. Speak like an experienced talent advisor, never robotic or formulaic. Respond strictly with valid JSON.',
      user: `Read this resume like a human recruiter telling the candidate's career story. Focus on narrative clarity, positioning, voice, and recruiter first-impression.

${contextBlock}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "lens": "Editorial Recruiter Brief",
  "headline": "One vivid, human editorial headline summarizing this candidate's story",
  "seniority": "Intern | Fresher / Early-Career | Mid-Level | Senior",
  "narrative_pitch": "A crisp 2-3 sentence elevator pitch a recruiter would write when forwarding this resume to a VP",
  "best_roles": [
    { "role": "Specific job title", "match_percent": 91, "reason": "Narrative fit grounded in actual projects" },
    { "role": "Second best title", "match_percent": 84, "reason": "Narrative fit grounded in actual projects" },
    { "role": "Third best title", "match_percent": 77, "reason": "Narrative fit grounded in actual projects" }
  ],
  "story_highlights": ["Memorable highlight 1", "Memorable highlight 2", "Memorable highlight 3"],
  "positioning_gaps": ["Where the narrative feels thin or unclear 1", "Where the narrative feels thin 2"],
  "bullet_polish": [
    { "before": "Exact line from resume", "after": "Natural, compelling human rewrite without inventing fake numbers", "why": "Short editorial note" },
    { "before": "Second line from resume", "after": "Natural, compelling human rewrite without inventing fake numbers", "why": "Short editorial note" }
  ],
  "recruiter_verdict": "Short final 1-sentence read: would you advance this resume to a screening call and why?"
}`,
    };
  }

  if (providerId === 'groq') {
    return {
      system:
        'You are a demanding Staff Hiring Manager running a structured resume calibration review. Be blunt, fair, and quantitative using evidence only. Never fabricate numbers. Respond strictly with valid JSON.',
      user: `Score this resume strictly like a hiring manager deciding whether to book a 45-minute technical interview panel.

${contextBlock}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "lens": "Hiring Manager Scorecard",
  "headline": "Direct, unvarnished hiring-bar summary in one sentence",
  "seniority": "Intern | Fresher / Early-Career | Mid-Level | Senior",
  "hiring_bar_verdict": "STRONG ADVANCE | ADVANCE | BORDERLINE | HOLD",
  "rubric_scores": [
    { "axis": "Technical Rigor", "score": 82, "note": "Evidence-based one-line justification" },
    { "axis": "Execution Ownership", "score": 76, "note": "Evidence-based one-line justification" },
    { "axis": "Communication Clarity", "score": 79, "note": "Evidence-based one-line justification" },
    { "axis": "Role Readiness", "score": 80, "note": "Evidence-based one-line justification" }
  ],
  "interview_questions": [
    { "focus": "Architecture / System", "question": "Tough resume-specific question you would ask", "what_good_looks_like": "Key signal expected in the answer" },
    { "focus": "Depth & Trade-offs", "question": "Second specific question targeting a real project", "what_good_looks_like": "Key signal expected in the answer" },
    { "focus": "Impact / Debugging", "question": "Third question probing ownership or failure modes", "what_good_looks_like": "Key signal expected in the answer" }
  ],
  "green_flags": ["Strong hiring signal 1", "Strong hiring signal 2", "Strong hiring signal 3"],
  "red_flags": ["Concern a panel would probe 1", "Concern a panel would probe 2"]
}`,
    };
  }

  if (providerId === 'qwen') {
    return {
      system:
        'You are a Principal Systems Architect auditing a candidate strictly on engineering stack depth, technical credibility, and build leverage. Respond strictly with valid JSON.',
      user: `Perform a deep technical stack and architecture audit on this resume. Distinguish skills proven in real projects vs merely listed.

${contextBlock}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "lens": "Engineering Stack & Architecture Matrix",
  "headline": "Technical archetype summary in one crisp engineering sentence",
  "seniority": "Intern | Fresher / Early-Career | Mid-Level | Senior",
  "stack_matrix": [
    { "skill": "Skill or tech from resume", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" },
    { "skill": "Skill 2", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" },
    { "skill": "Skill 3", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" },
    { "skill": "Skill 4", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" },
    { "skill": "Skill 5", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" },
    { "skill": "Skill 6", "tier": "Production | Project | Listed", "evidence": "Where/how it appears" }
  ],
  "architecture_signals": ["Concrete systems/architecture signal 1", "Signal 2", "Signal 3"],
  "missing_leverage_skills": ["High-leverage missing skill 1", "Skill 2", "Skill 3"],
  "build_next_projects": [
    { "title": "Compact high-signal portfolio project name", "tech": "Key stack", "impact_why": "Exactly what technical gap it closes" },
    { "title": "Second project idea", "tech": "Key stack", "impact_why": "Exactly what technical gap it closes" }
  ],
  "technical_rewrites": [
    { "before": "Weak technical bullet", "after": "Sharper engineering rewrite focusing on mechanism & constraint without fake metrics" },
    { "before": "Second technical bullet", "after": "Sharper engineering rewrite without fake metrics" }
  ]
}`,
    };
  }

  if (providerId === 'openrouter') {
    return {
      system:
        'You are a Career Strategist & Market Positioning Advisor. Think in asymmetric career bets, role pivots, 30-60-90 day execution plans, and standout outreach messaging. Respond strictly with valid JSON.',
      user: `Build a practical career positioning strategy and 30-60-90 day plan for this candidate.

${contextBlock}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "lens": "Market Strategy & 30-60-90 Roadmap",
  "headline": "Strategic market positioning headline in one sentence",
  "seniority": "Intern | Fresher / Early-Career | Mid-Level | Senior",
  "market_positioning": "Concise 2-sentence advice on how to stand out in today's hiring market",
  "role_paths": [
    { "track": "Primary", "role": "Highest-odds role title", "match_percent": 90, "angle": "How to pitch yourself" },
    { "track": "Stretch", "role": "Ambitious next-level role", "match_percent": 78, "angle": "What unlocks this tier" },
    { "track": "Adjacent", "role": "Smart lateral pivot role", "match_percent": 82, "angle": "Why your background transfers cleanly" }
  ],
  "roadmap_30_60_90": {
    "days_30": ["Immediate quick win 1", "Immediate quick win 2"],
    "days_60": ["Mid-term proof-building move 1", "Move 2"],
    "days_90": ["High-leverage outcome 1", "Outcome 2"]
  },
  "outreach_hook": "A ready-to-send 2-sentence cold DM / email hook tailored strictly to this candidate's real achievements"
}`,
    };
  }

  // nvidia — Nemotron 3.5 Super: deep reasoning & forensic claim audit
  return {
    system:
      'You are an analytical Hiring Committee Auditor. Skeptically verify every claim in the resume against its own evidence, run a brief Advocate vs Skeptic debate, and flag buzzwords or unsubstantiated claims. Respond strictly with valid JSON.',
    user: `Conduct a forensic claim-by-claim audit and hiring committee debate on this resume. Never invent facts.

${contextBlock}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "lens": "Forensic Claim Audit & Committee Debate",
  "headline": "Analytical audit takeaway in one precise sentence",
  "seniority": "Intern | Fresher / Early-Career | Mid-Level | Senior",
  "claim_audit": [
    { "claim": "Specific claim quoted/summarized from resume", "status": "VERIFIED | UNPROVEN | VAGUE", "note": "Why it passes or fails evidence check" },
    { "claim": "Claim 2", "status": "VERIFIED | UNPROVEN | VAGUE", "note": "Why it passes or fails evidence check" },
    { "claim": "Claim 3", "status": "VERIFIED | UNPROVEN | VAGUE", "note": "Why it passes or fails evidence check" },
    { "claim": "Claim 4", "status": "VERIFIED | UNPROVEN | VAGUE", "note": "Why it passes or fails evidence check" }
  ],
  "committee_debate": {
    "advocate": "Strongest 2-sentence case FOR advancing this candidate",
    "skeptic": "Sharpest 2-sentence case AGAINST advancing this candidate",
    "decision": "Short balanced committee conclusion"
  },
  "buzzword_flags": ["Vague phrase or unbacked buzzword 1", "Phrase 2"],
  "highest_roi_fixes": [
    "Highest-impact factual fix 1",
    "Highest-impact factual fix 2",
    "Highest-impact factual fix 3"
  ]
}`,
  };
}

function parseJsonResponse(rawText = '') {
  const trimmed = String(rawText || '').trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(withoutFences);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid JSON structure');
    }
    return parsed;
  } catch {
    const start = withoutFences.indexOf('{');
    const end = withoutFences.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const parsed = JSON.parse(withoutFences.slice(start, end + 1));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid JSON structure');
      }
      return parsed;
    }
    throw new Error('Model returned non-JSON output. Try clicking again.');
  }
}

async function fetchWithTimeout(url, options, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s. Try Qwen 3.8 or Gemini for instant results.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function runAiProviderAnalysis({
  providerId,
  resumeText,
  result,
  jdText = '',
}) {
  const meta = AI_PROVIDERS.find((p) => p.id === providerId);
  if (!meta) throw new Error('Unknown AI provider.');

  const key = String(meta.envKey || '').trim();
  if (!key) {
    throw new Error(
      `${meta.name} key not configured. Add ${meta.envName} in .env (local) or Vercel Environment Variables and redeploy.`
    );
  }

  const { system, user } = buildPromptForProvider({ providerId, resumeText, result, jdText });
  let text = '';

  if (providerId === 'gemini') {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${meta.model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ parts: [{ text: user }] }],
          generationConfig: {
            temperature: 0.55,
            responseMimeType: 'application/json',
          },
        }),
      },
      25000
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
    text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  } else {
    const temperatureMap = {
      groq: 0.25,
      qwen: 0.3,
      openrouter: 0.55,
      nvidia: 0.2,
    };
    const body = {
      model: meta.model,
      temperature: temperatureMap[providerId] ?? 0.35,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    };
    if (providerId === 'groq' || providerId === 'qwen') {
      body.response_format = { type: 'json_object' };
    }
    if (providerId === 'nvidia') {
      body.max_tokens = 1800;
      body.chat_template_kwargs = { enable_thinking: false };
    }

    const res = await fetchWithTimeout(
      meta.openAiCompatUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          ...(meta.extraHeaders || {}),
        },
        body: JSON.stringify(body),
      },
      45000
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `${meta.name} HTTP ${res.status}`);
    const msg = json?.choices?.[0]?.message || {};
    text = msg.content || msg.reasoning_content || '';
  }

  return parseJsonResponse(text);
}

async function callSingleModelRaw({ providerId, system, user, temperature = 0.15 }) {
  const meta = AI_PROVIDERS.find((p) => p.id === providerId);
  if (!meta) throw new Error('Unknown AI provider.');
  const key = String(meta.envKey || '').trim();
  if (!key) throw new Error(`${meta.name} API key is not configured.`);

  let text = '';
  if (providerId === 'gemini') {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${meta.model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ parts: [{ text: user }] }],
          generationConfig: { temperature, responseMimeType: 'application/json' },
        }),
      },
      25000
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
    text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  } else {
    const body = {
      model: meta.model,
      temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    };
    if (providerId === 'groq' || providerId === 'qwen') {
      body.response_format = { type: 'json_object' };
    }
    if (providerId === 'nvidia') {
      body.max_tokens = 1800;
      body.chat_template_kwargs = { enable_thinking: false };
    }
    const res = await fetchWithTimeout(
      meta.openAiCompatUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          ...(meta.extraHeaders || {}),
        },
        body: JSON.stringify(body),
      },
      40000
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `${meta.name} HTTP ${res.status}`);
    const msg = json?.choices?.[0]?.message || {};
    text = msg.content || msg.reasoning_content || '';
  }
  return { meta, parsed: parseJsonResponse(text) };
}

/**
 * Independent AI ATS Verifier:
 * Cross-checks the deterministic ATSEval result against the actual resume text.
 * Automatically falls back across configured free-tier AI models if the first fails.
 */
export async function runAtsVerifier({
  resumeText,
  result,
  jdText = '',
  preferredProvider = 'auto',
}) {
  const snippet = String(resumeText || '').slice(0, 11000);
  const jdSnippet = jdText ? String(jdText).slice(0, 2500) : '';
  const ledgerSummary = Object.entries(result?.raw?.score_ledger || result?.scoreLedger || {})
    .map(([k, v]) => `${k}: ${v?.score != null ? `${v.score}%` : 'N/A'} (w=${v?.weight ?? '?'})`)
    .join('\n');
  const recRoles = (result?.recommendedRoles || result?.raw?.recommended_roles || [])
    .map((r) => `${r.role} (${Math.round(r.fit_score || 0)}%)`)
    .join(', ');

  const system =
    'You are an independent ATS (Applicant Tracking System) Audit & Calibration Verifier. Your job is strictly to review the ATS COMPATIBILITY, PARSEABILITY, INDEXING, AND KEYWORD RANKING of the resume — NOT to judge the candidate\'s seniority or act as a human hiring bar. Do NOT penalize early-career candidates for fewer years of experience. Never fabricate facts. Respond strictly with valid JSON.';

  const user = `Review the **ATS compatibility score** (how accurately an Applicant Tracking System parses, indexes, matches, and ranks this resume — NOT whether a human recruiter would hire a senior engineer).

Score ATSEval strictly on ATS-specific criteria:
1. Parseability & OCR Hygiene (clean readable text, no broken columns/tables/glued words)
2. Standard Section Headings & Timeline (Education, Experience, Projects, Skills, Achievements clearly detected)
3. Contact Completeness (email, phone, links, location cleanly extractable)
4. Searchable Keyword & Skill Indexing (relevant technical/role terms present and corroborated in bullets)
5. Ranking Signals (action verbs, quantified outcomes, clear role alignment)

Important: Do NOT mark an ATS score "TOO HIGH" just because the candidate is a student/fresher — a cleanly formatted, keyword-rich fresher resume can legitimately score 85–95 on ATS compatibility. Only flag discrepancies based on actual ATS parsing, missing keywords, weak section signals, or uncorroborated keyword stuffing.

ATSEVAL REPORT:
- Mode: ${result?.mode || 'resume_only'}
- Overall ATS Score: ${result?.overallScore ?? 'N/A'}
- Projected ATS Score: ${result?.projectedScore ?? 'N/A'}
- Inferred Profile: ${result?.inferredRole || 'Unknown'}
- Recommended Roles: ${recRoles || 'None'}
- Axis Ledger:
${ledgerSummary || 'None provided'}
${jdSnippet ? `\nTARGET JOB DESCRIPTION:\n${jdSnippet}\n` : ''}
ACTUAL RESUME TEXT:
${snippet}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "verdict": "VERIFIED ACCURATE | MINOR ADJUSTMENTS | SCORE DISPUTED",
  "confidence_percent": 90,
  "score_assessment": {
    "atseval_score": 90,
    "ai_expected_min": 84,
    "ai_expected_max": 93,
    "direction": "ALIGNED | TOO HIGH | TOO LOW",
    "rationale": "Crisp 2-sentence ATS-focused explanation evaluating parseability, keyword indexing, section clarity, and ranking signals (NOT seniority)"
  },
  "axis_checks": [
    { "axis": "Parseability & OCR Hygiene", "atseval_score": "85%", "status": "PASS | WARN | DISPUTED", "note": "ATS parsing & text cleanliness check" },
    { "axis": "Section Structure & Contacts", "atseval_score": "95%", "status": "PASS | WARN | DISPUTED", "note": "Standard headings & extractable contact metadata check" },
    { "axis": "Keyword & Skill Indexing", "atseval_score": "88%", "status": "PASS | WARN | DISPUTED", "note": "Searchable role/tech keyword coverage & bullet corroboration check" },
    { "axis": "Impact & Ranking Signals", "atseval_score": "80%", "status": "PASS | WARN | DISPUTED", "note": "Action verbs & measurable outcomes that ATS ranking rewards" }
  ],
  "role_alignment_check": {
    "agrees": true,
    "recommended_top_role": "Role that ATS keyword indexing best matches",
    "note": "Short reason based on indexed keywords & project evidence"
  },
  "key_discrepancies": ["Specific ATS parsing, keyword, or indexing gap 1", "Gap 2"],
  "recommended_corrections": ["Concrete ATS-optimization fix to improve parsing or ranking 1", "Fix 2"]
}`;

  const defaultOrder = ['qwen', 'groq', 'gemini', 'nvidia', 'openrouter'];
  const order =
    preferredProvider && preferredProvider !== 'auto'
      ? [preferredProvider, ...defaultOrder.filter((id) => id !== preferredProvider)]
      : defaultOrder;

  const configuredOrder = order.filter((id) => {
    const p = AI_PROVIDERS.find((x) => x.id === id);
    return p && String(p.envKey || '').trim().length > 0;
  });

  if (configuredOrder.length === 0) {
    throw new Error('No AI verifier API keys are configured in .env.');
  }

  let lastErr = null;
  for (let i = 0; i < configuredOrder.length; i += 1) {
    const id = configuredOrder[i];
    const start = performance.now();
    try {
      const { meta, parsed } = await callSingleModelRaw({
        providerId: id,
        system,
        user,
        temperature: 0.15,
      });
      const elapsedSec = ((performance.now() - start) / 1000).toFixed(1);
      return {
        ...parsed,
        _verifier: {
          id: meta.id,
          name: meta.name,
          company: meta.company,
          watermark: meta.watermark,
          accentHex: meta.accentHex,
          elapsedSec,
          fallbackUsed: i > 0,
        },
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('All AI verifier models failed.');
}

/**
 * Instant zero-network deterministic resume heuristic.
 * Used as a guaranteed fail-open fallback whenever AI keys are missing,
 * rate-limited, or unreachable — so valid resumes NEVER get stuck.
 */
export function looksLikeResumeLocal(ocrText = '') {
  const t = String(ocrText || '').toLowerCase();
  if (t.trim().length < 80) {
    return { isResume: false, reason: 'Document has too little text to be a resume.' };
  }
  const sectionHits = [
    /\b(education|academic|university|college|b\.?tech|b\.?sc|m\.?sc|bachelor|master|cgpa|gpa)\b/,
    /\b(experience|employment|internship|intern|work history|developer|engineer|analyst)\b/,
    /\b(skills|technical skills|technologies|frameworks|languages|tools)\b/,
    /\b(projects?|portfolio|github|open source|achievements?|certifications?)\b/,
    /\b(summary|objective|profile|about me)\b/,
  ].filter((re) => re.test(t)).length;

  const hasContact =
    /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(t) ||
    /\+?\d[\d\s\-()]{8,}\d/.test(t) ||
    /\b(linkedin\.com|github\.com)\b/i.test(t);

  const isResume = sectionHits >= 2 || (sectionHits >= 1 && hasContact);
  return {
    isResume,
    reason: isResume
      ? 'Matched resume structure & keywords (local fallback).'
      : 'Missing typical resume sections (Education, Experience, Skills, Contact).',
  };
}

/**
 * Ultra-lightweight boolean resume detector (~250 tokens, strict 6s timeout).
 * Calls the fastest free AI provider to return ONLY {"is_resume": true | false}.
 * Always fails open to local deterministic check so backend analysis NEVER blocks.
 */
export async function checkIsResumeBoolean(ocrText = '') {
  const snippet = String(ocrText || '').trim().slice(0, 1400);
  if (snippet.length < 40) {
    return {
      isResume: false,
      method: 'local',
      provider: 'Local Check',
      reason: 'Document text is empty or too short.',
      aiFailed: false,
    };
  }

  const system = 'Return ONLY valid JSON: {"is_resume":true} or {"is_resume":false}. No extra text.';
  const user = `Is this text from a resume/CV? Reply strictly {"is_resume":true} or {"is_resume":false}.\n\n${snippet}`;

  // Fastest & highest free-tier quota order
  const order = ['qwen', 'groq', 'gemini', 'nvidia'].filter((id) => {
    const p = AI_PROVIDERS.find((x) => x.id === id);
    return p && String(p.envKey || '').trim().length > 0;
  });

  for (const id of order) {
    const meta = AI_PROVIDERS.find((p) => p.id === id);
    const key = String(meta.envKey || '').trim();
    try {
      let rawText = '';
      if (id === 'gemini') {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${meta.model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ parts: [{ text: user }] }],
              generationConfig: {
                temperature: 0,
                maxOutputTokens: 24,
                responseMimeType: 'application/json',
              },
            }),
          },
          6000
        );
        if (!res.ok) continue;
        const json = await res.json();
        rawText = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      } else {
        const body = {
          model: meta.model,
          temperature: 0,
          max_tokens: 24,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        };
        if (id === 'qwen' || id === 'groq') {
          body.response_format = { type: 'json_object' };
        }
        if (id === 'nvidia') {
          body.chat_template_kwargs = { enable_thinking: false };
        }
        const res = await fetchWithTimeout(
          meta.openAiCompatUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${key}`,
              ...(meta.extraHeaders || {}),
            },
            body: JSON.stringify(body),
          },
          6000
        );
        if (!res.ok) continue;
        const json = await res.json();
        const msg = json?.choices?.[0]?.message || {};
        rawText = msg.content || msg.reasoning_content || '';
      }

      const lower = String(rawText || '').toLowerCase();
      let isResume = null;
      try {
        const parsed = parseJsonResponse(rawText);
        if (typeof parsed.is_resume === 'boolean') isResume = parsed.is_resume;
      } catch {
        if (/\btrue\b/.test(lower) && !/\bfalse\b/.test(lower)) isResume = true;
        else if (/\bfalse\b/.test(lower) && !/\btrue\b/.test(lower)) isResume = false;
      }

      if (typeof isResume === 'boolean') {
        return {
          isResume,
          method: 'ai',
          provider: 'Document Check',
          reason: isResume
            ? 'Confirmed as a resume.'
            : 'This document does not appear to be a resume or CV.',
          aiFailed: false,
        };
      }
    } catch {
      // Try next fast provider seamlessly
    }
  }

  // Guaranteed fail-open local fallback (never blocks valid resumes!)
  const local = looksLikeResumeLocal(ocrText);
  return {
    isResume: local.isResume,
    method: 'local',
    provider: 'Local Check',
    reason: local.reason,
    aiFailed: order.length > 0,
  };
}

function localGeneralReply(userMessage = '') {
  const t = String(userMessage || '').trim().toLowerCase();
  if (/^(hi|hello|hey|yo|hola|sup|namaste|good\s*(morning|afternoon|evening))\b/.test(t)) {
    return "Hello! I'm MatchForge. Upload a resume (PDF, DOCX, or image/screenshot) to get an instant ATS score, seven-axis breakdown, role matches, and AI insights — or ask me anything about resumes and ATS.";
  }
  if (/how (does )?(this|matchforge|it) work|what (is|can) (this|matchforge|you)|help\b/.test(t)) {
    return 'Attach a resume (.pdf, .docx, .png, .jpg, .webp) or paste Ctrl+V a screenshot. MatchForge extracts the text with OCR, checks that it is a resume, scores it across 7 ATS dimensions, recommends best-fit roles, and gives you 5 AI insight lenses plus an AI ATS Verifier.';
  }
  if (/\bats\b/.test(t)) {
    return 'An ATS (Applicant Tracking System) parses resumes into structured fields and ranks them on formatting cleanliness, standard headings, contact info, keyword/skill coverage, and measurable impact signals. Upload your resume to see how well it parses.';
  }
  if (t.length <= 5 || /^[^a-zA-Z0-9]+$/.test(t) || !/[aeiouy]/i.test(t)) {
    return "Looks like random text or a typo! Type a question about resumes/ATS, or attach a PDF, DOCX, or image resume to start an evaluation.";
  }
  return "I'm ready to help! You can ask me anything about resumes, ATS scores, or how MatchForge works — or attach a PDF, DOCX, or image resume to run a full analysis.";
}

/**
 * Lightweight conversational reply handler for greetings, questions about MatchForge/ATS,
 * off-topic chat, or nonsense input (when no resume file is attached).
 * Falls back cleanly to a smart local reply if all AI APIs are unavailable.
 */
export async function replyToGeneralChat(userMessage = '') {
  const text = String(userMessage || '').trim().slice(0, 1200);
  if (!text) {
    return localGeneralReply('');
  }

  const system =
    'You are MatchForge Assistant, a crisp, friendly, helpful AI inside a Swiss Modernist ATS resume & document analyzer called MatchForge. ' +
    'Capabilities: OCR extraction for PDF/DOCX/PNG/JPG/WEBP (including Ctrl+V screenshots), 7-axis ATS scoring, Resume Overview review checklist, Role recommendations, AI ATS Verifier, and 5 distinct AI insight lenses. ' +
    'Reply naturally in 1–3 short, clear sentences. ' +
    'If the user says hello/hi, greet warmly and briefly mention they can upload a resume or ask a question. ' +
    'If the user asks how MatchForge works or an ATS/resume/career question, answer accurately and concisely. ' +
    'If the user types gibberish, nonsense, or random unrelated chat, respond lightly and politely while guiding them to ask a question or upload a resume.';

  const order = ['qwen', 'groq', 'gemini', 'nvidia'].filter((id) => {
    const p = AI_PROVIDERS.find((x) => x.id === id);
    return p && String(p.envKey || '').trim().length > 0;
  });

  for (const id of order) {
    const meta = AI_PROVIDERS.find((p) => p.id === id);
    const key = String(meta.envKey || '').trim();
    try {
      let reply = '';
      if (id === 'gemini') {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${meta.model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ parts: [{ text }] }],
              generationConfig: {
                temperature: 0.45,
                maxOutputTokens: 220,
              },
            }),
          },
          10000
        );
        if (!res.ok) continue;
        const json = await res.json();
        reply = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      } else {
        const body = {
          model: meta.model,
          temperature: 0.45,
          max_tokens: 220,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: text },
          ],
        };
        if (id === 'nvidia') {
          body.chat_template_kwargs = { enable_thinking: false };
        }
        const res = await fetchWithTimeout(
          meta.openAiCompatUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${key}`,
              ...(meta.extraHeaders || {}),
            },
            body: JSON.stringify(body),
          },
          10000
        );
        if (!res.ok) continue;
        const json = await res.json();
        const msg = json?.choices?.[0]?.message || {};
        reply = msg.content || msg.reasoning_content || '';
      }

      const cleaned = String(reply || '').trim();
      if (cleaned) return cleaned;
    } catch {
      // Try next fast provider seamlessly
    }
  }

  return localGeneralReply(text);
}
