import axios from 'axios';
import { getHistoryItems, getSettings } from './utils';
import { extractTextFromFile } from './ocr';

export function createApiClient(baseUrlOverride) {
  const settings = getSettings();
  const baseURL = (baseUrlOverride || settings.apiBaseUrl || 'https://atseval.onrender.com').replace(
    /\/+$/,
    ''
  );
  return axios.create({
    baseURL,
    timeout: 25000,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Check ATSEval API health: GET /health
 */
export async function checkHealth(baseUrlOverride) {
  const client = createApiClient(baseUrlOverride);
  try {
    const start = performance.now();
    const res = await client.get('/health', { timeout: 10000 });
    const latencyMs = Math.round(performance.now() - start);
    return {
      online: true,
      latencyMs,
      data: res.data,
      requestId: res.headers['x-request-id'] || null,
    };
  } catch (err) {
    return {
      online: false,
      latencyMs: null,
      error: err?.message || 'API unreachable',
      data: null,
    };
  }
}

/**
 * Fetch root service metadata: GET /
 */
export async function getServiceMeta(baseUrlOverride) {
  const client = createApiClient(baseUrlOverride);
  const res = await client.get('/');
  return res.data;
}

/**
 * Strictly conform to ATSEval AnalyzeRequest (Pydantic extra="forbid")
 * POST /api/v1/ats/analyze
 */
export async function analyzeResume({
  resumeText,
  jobDescription = null,
  targetRole = null,
  locale = null,
  region = null,
  customWeights = null,
  topNRecommendations = 10,
}) {
  const client = createApiClient();
  const settings = getSettings();

  const resumeTextClean = String(resumeText || '').trim();
  if (!resumeTextClean) {
    throw new Error('Resume text is empty.');
  }

  const body = {
    resume_text: resumeTextClean.slice(0, 200000),
    job_description: jobDescription && jobDescription.trim() ? jobDescription.trim().slice(0, 100000) : null,
    target_role: targetRole && targetRole.trim() ? targetRole.trim().slice(0, 200) : null,
    locale: locale || settings.locale || 'en',
    region: region || settings.region || 'IN',
    top_n_recommendations:
      typeof topNRecommendations === 'number'
        ? Math.max(0, Math.min(50, topNRecommendations))
        : settings.topNRecommendations ?? 10,
  };

  if (customWeights && typeof customWeights === 'object' && Object.keys(customWeights).length > 0) {
    body.custom_weights = customWeights;
  }

  const res = await client.post('/api/v1/ats/analyze', body);
  return {
    data: res.data,
    requestId: res.headers['x-request-id'] || null,
    processTimeMs: res.headers['x-process-time-ms'] || null,
    source: 'atseval-api',
  };
}

/**
 * Upload helper for generic backends (`POST /documents/upload`).
 * Gracefully returns local metadata when connected to stateless ATSEval API or offline.
 */
export async function uploadDocument(file, onProgress) {
  const settings = getSettings();
  const client = createApiClient();
  const formData = new FormData();
  formData.append('file', file);

  try {
    if (settings.ocrEngine === 'backend') {
      const res = await client.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            onProgress?.(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      return { ok: true, source: 'backend', data: res.data };
    }
  } catch {
    // Graceful local fallback
  }

  onProgress?.(100);
  return {
    ok: true,
    source: 'local',
    data: {
      name: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
    },
  };
}

/**
 * OCR extraction helper: tries `POST /ocr/extract` if backend engine is selected,
 * otherwise falls back seamlessly to client-side Tesseract.js / PDF.js.
 */
export async function extractOcr(file, options = {}) {
  const settings = getSettings();
  const useBackend = (options.engine || settings.ocrEngine) === 'backend';

  if (useBackend) {
    try {
      const client = createApiClient();
      const formData = new FormData();
      formData.append('file', file);
      if (options.language) formData.append('language', options.language);

      options.onProgress?.({ progress: 15, status: 'Sending file to Backend OCR API...' });
      const res = await client.post('/ocr/extract', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 20000,
      });

      if (res.data && typeof res.data.text === 'string') {
        options.onProgress?.({ progress: 100, status: 'Backend OCR complete' });
        return {
          text: res.data.text,
          confidence: res.data.confidence ?? 92,
          engine: res.data.engine || 'backend-api',
          pages: res.data.pages || 1,
          fallbackUsed: false,
        };
      }
    } catch {
      options.onProgress?.({
        progress: 10,
        status: 'Backend OCR unavailable — switching to local Tesseract.js...',
      });
    }
  }

  const localResult = await extractTextFromFile(file, options);
  return {
    ...localResult,
    fallbackUsed: useBackend,
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'have', 'has', 'had',
  'will', 'would', 'should', 'could', 'your', 'you', 'our', 'about', 'into', 'over', 'more', 'than',
  'such', 'also', 'other', 'their', 'there', 'which', 'what', 'when', 'where', 'using', 'used', 'work',
  'working', 'experience', 'years', 'year', 'strong', 'solid', 'hands', 'good', 'ability', 'seeking',
  'role', 'team', 'required', 'requirements', 'preferred', 'qualifications', 'skills', 'plus', 'etc',
  'across', 'within', 'including', 'knowledge', 'understanding', 'built', 'lead', 'leading', 'design',
]);

function tokenizeKeywords(text) {
  if (!text) return [];
  const matches = text.toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g) || [];
  const freq = new Map();
  for (const raw of matches) {
    const token = raw.replace(/[.,-]+$/, '');
    if (token.length < 2 || STOP_WORDS.has(token)) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);
}

/**
 * Deterministic local fallback matcher producing an ATSEval-compatible response shape
 */
export function computeLocalMatch(sourceText = '', targetText = '', targetRole = '') {
  const srcLower = sourceText.toLowerCase();
  const srcTokens = new Set(tokenizeKeywords(sourceText));
  const targetTokens = tokenizeKeywords(targetText || targetRole).slice(0, 35);

  const matched = [];
  const partial = [];
  const missing = [];

  for (const kw of targetTokens) {
    if (srcTokens.has(kw) || srcLower.includes(kw)) {
      matched.push(kw);
    } else if (kw.length >= 4 && Array.from(srcTokens).some((s) => s.includes(kw.slice(0, 4)) || kw.includes(s.slice(0, 4)))) {
      partial.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const total = Math.max(1, targetTokens.length);
  const keywordScore = targetText.trim()
    ? Math.round(((matched.length + partial.length * 0.5) / total) * 100)
    : Math.min(92, Math.round(srcTokens.size * 1.4));

  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(sourceText);
  const hasPhone = /(?:\+?\d[\d\s\-()]{7,}\d)/.test(sourceText);
  const hasLinkedIn = /linkedin\.com/i.test(sourceText);
  const hasGitHub = /github\.com/i.test(sourceText);
  const contactScore = Math.min(100, (hasEmail ? 35 : 0) + (hasPhone ? 35 : 0) + (hasLinkedIn ? 15 : 0) + (hasGitHub ? 15 : 0));

  const sectionChecks = ['summary', 'experience', 'skills', 'education', 'project'];
  const detectedSections = sectionChecks.filter((s) => srcLower.includes(s));
  const missingSections = sectionChecks.filter((s) => !srcLower.includes(s));
  const structureScore = Math.round((detectedSections.length / sectionChecks.length) * 100);

  const quantifiedMatches = sourceText.match(/\b\d+(?:\.\d+)?\s*(?:%|\+|k|m|x|years?|hrs?|hours?|days?)\b/gi) || [];
  const impactScore = Math.min(100, 35 + quantifiedMatches.length * 10);

  const skillDepthScore = targetText.trim() ? Math.min(100, Math.round(keywordScore * 0.9 + 10)) : Math.min(90, 45 + srcTokens.size);
  const evidenceScore = Math.round((skillDepthScore * 0.5 + impactScore * 0.5));
  const hygieneScore = sourceText.length > 80 ? 88 : 55;

  const isJdMode = Boolean(targetText && targetText.trim());
  const overall = isJdMode
    ? Math.round(
        keywordScore * 0.26 +
          skillDepthScore * 0.18 +
          impactScore * 0.18 +
          evidenceScore * 0.12 +
          structureScore * 0.12 +
          hygieneScore * 0.08 +
          contactScore * 0.06
      )
    : Math.round(
        skillDepthScore * 0.24 +
          impactScore * 0.24 +
          evidenceScore * 0.16 +
          structureScore * 0.16 +
          hygieneScore * 0.12 +
          contactScore * 0.08
      );

  const projected = Math.min(100, overall + Math.min(18, missing.length * 2 + (hasLinkedIn ? 0 : 3)));

  return {
    mode: isJdMode ? 'job_description' : 'resume_only',
    overall_score: overall,
    projected_score: projected,
    projected_score_breakdown: {
      overall_score: overall,
      projected_score: projected,
      total_gain: projected - overall,
      per_suggestion_gains: missing.slice(0, 5).map((kw) => ({
        title: `Add verified evidence for "${kw}"`,
        gain: 2,
      })),
    },
    score_ledger: {
      role_alignment: {
        score: isJdMode ? keywordScore : null,
        weight: isJdMode ? 0.26 : 0,
        weighted_points: isJdMode ? Number((keywordScore * 0.26).toFixed(2)) : 0,
        confidence_or_status: isJdMode ? 'local_fallback' : 'not scored',
        evidence_used: isJdMode
          ? [`${matched.length} exact keyword matches`, `${partial.length} partial overlaps`]
          : [
              `Recommended roles to apply: ${targetRole || 'Full-Stack Engineer'} (offline estimate — reconnect API for exact fit scores).`,
            ],
        deductions_or_bonuses: missing.length ? [`${missing.length} target terms missing`] : [],
      },
      skill_depth: {
        score: skillDepthScore,
        weight: isJdMode ? 0.18 : 0.24,
        weighted_points: Number((skillDepthScore * (isJdMode ? 0.18 : 0.24)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: [`${srcTokens.size} unique terms detected`],
        deductions_or_bonuses: [],
      },
      impact_execution: {
        score: impactScore,
        weight: isJdMode ? 0.18 : 0.24,
        weighted_points: Number((impactScore * (isJdMode ? 0.18 : 0.24)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: [`${quantifiedMatches.length} quantified metrics found`],
        deductions_or_bonuses: [],
      },
      evidence_consistency: {
        score: evidenceScore,
        weight: isJdMode ? 0.12 : 0.16,
        weighted_points: Number((evidenceScore * (isJdMode ? 0.12 : 0.16)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: ['Cross-checked skill terms against resume body'],
        deductions_or_bonuses: [],
      },
      structure_timeline: {
        score: structureScore,
        weight: isJdMode ? 0.12 : 0.16,
        weighted_points: Number((structureScore * (isJdMode ? 0.12 : 0.16)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: detectedSections.map((s) => `Section detected: ${s}`),
        deductions_or_bonuses: missingSections.map((s) => `Missing section: ${s}`),
      },
      ocr_hygiene: {
        score: hygieneScore,
        weight: isJdMode ? 0.08 : 0.12,
        weighted_points: Number((hygieneScore * (isJdMode ? 0.08 : 0.12)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: [`${sourceText.split(/\s+/).filter(Boolean).length} words parsed`],
        deductions_or_bonuses: [],
      },
      contact_completeness: {
        score: contactScore,
        weight: isJdMode ? 0.06 : 0.08,
        weighted_points: Number((contactScore * (isJdMode ? 0.06 : 0.08)).toFixed(2)),
        confidence_or_status: 'local_fallback',
        evidence_used: [hasEmail ? 'Email detected' : null, hasPhone ? 'Phone detected' : null, hasLinkedIn ? 'LinkedIn detected' : null, hasGitHub ? 'GitHub detected' : null].filter(Boolean),
        deductions_or_bonuses: [!hasEmail ? 'Missing email' : null, !hasPhone ? 'Missing phone' : null].filter(Boolean),
      },
    },
    inferred_profile: {
      likely_role: targetRole || 'Software / Engineering Candidate',
      confidence: 0.72,
      top_roles: [],
      estimated_years_experience: null,
    },
    recommended_roles: isJdMode
      ? []
      : [
          {
            role: targetRole || 'Full-Stack Engineer',
            fit_score: overall,
            fit_label: overall >= 75 ? 'Strong Fit' : overall >= 50 ? 'Good Fit' : 'Emerging Fit',
            matched_core_skills: tokenizeKeywords(sourceText).slice(0, 5),
            missing_core_skills: [],
          },
        ],
    job_alignment: isJdMode
      ? {
          required_matched: matched,
          preferred_matched: partial,
          missing_requirements: missing,
          semantic_similarity: Number((keywordScore / 100).toFixed(2)),
          jd_match_score: keywordScore,
        }
      : null,
    structure_audit: {
      structure_score: structureScore,
      structure_rating: structureScore >= 80 ? 'Strong' : structureScore >= 60 ? 'Good' : 'Needs Improvement',
      detected_sections: detectedSections,
      missing_sections: missingSections,
    },
    impact_analysis: {
      quantified_bullets_count: quantifiedMatches.length,
      strong_action_verbs_found: [],
      weak_phrases_found: [],
    },
    evidence_consistency: {
      cross_validated_skills: matched,
      uncorroborated_skills: [],
      relevance_score_out_of_10: Number((evidenceScore / 10).toFixed(1)),
    },
    ocr_hygiene: {
      raw_word_count: sourceText.split(/\s+/).filter(Boolean).length,
      word_count: sourceText.split(/\s+/).filter(Boolean).length,
      estimated_pages: Math.max(1, Math.ceil(sourceText.split(/\s+/).filter(Boolean).length / 500)),
      issues: [],
    },
    contact_findings: {
      detected: {
        ...(hasEmail ? { email: 'detected' } : {}),
        ...(hasPhone ? { phone: 'detected' } : {}),
        ...(hasLinkedIn ? { linkedin: 'detected' } : {}),
        ...(hasGitHub ? { github: 'detected' } : {}),
      },
      not_found: [
        !hasEmail ? 'email' : null,
        !hasPhone ? 'phone' : null,
        !hasLinkedIn ? 'linkedin' : null,
        !hasGitHub ? 'github' : null,
      ].filter(Boolean),
    },
    resume_detection: {
      is_resume: sourceText.split(/\s+/).filter(Boolean).length >= 30,
      signals_found: [hasEmail || hasPhone, detectedSections.length >= 2, srcLower.includes('education') || srcLower.includes('experience'), srcLower.includes('skill')].filter(Boolean).length,
      signals: {
        email_or_phone: hasEmail || hasPhone,
        at_least_two_headings: detectedSections.length >= 2,
        degree_or_job_entry: srcLower.includes('education') || srcLower.includes('experience'),
        skills_list: srcLower.includes('skill'),
      },
      message: 'Local fallback analysis',
    },
    strengths: detectedSections.length >= 3 ? [`Detected ${detectedSections.length}/5 core sections (${detectedSections.join(', ')}).`] : [],
    gaps: missingSections.length ? [`Missing section(s): ${missingSections.join(', ')}.`] : [],
    ai_intelligence: {
      provider_status: {
        provider: 'local_keyword_fallback',
        is_external: false,
        available: true,
        fallback_active: true,
      },
      ai_guidance: {
        personalized_recommendations: missing.slice(0, 6).map((kw) => ({
          priority: 'high',
          action: `Incorporate "${kw}" naturally in your Skills or Experience section with concrete project impact.`,
        })),
      },
    },
  };
}

/**
 * Primary MatchForge analysis function.
 * Calls ATSEval `POST /api/v1/ats/analyze` and seamlessly falls back to local scoring if offline.
 */
export async function runMatch(sourceText, targetText = '', options = {}) {
  try {
    const apiRes = await analyzeResume({
      resumeText: sourceText,
      jobDescription: targetText,
      targetRole: options.targetRole || null,
      locale: options.locale || null,
      region: options.region || null,
      customWeights: options.customWeights || null,
      topNRecommendations: options.topNRecommendations ?? 10,
    });
    return {
      ...normalizeMatchResult(apiRes.data),
      raw: apiRes.data,
      source: 'atseval-api',
      fallbackUsed: false,
      requestId: apiRes.requestId,
      processTimeMs: apiRes.processTimeMs,
    };
  } catch (err) {
    const fallbackData = computeLocalMatch(sourceText, targetText, options.targetRole);
    return {
      ...normalizeMatchResult(fallbackData),
      raw: fallbackData,
      source: 'local-fallback',
      fallbackUsed: true,
      fallbackReason:
        err?.response?.data?.detail || err?.message || 'ATSEval API unreachable — using local matcher',
    };
  }
}

export function normalizeMatchResult(data) {
  if (!data) return null;
  const alignment = data.job_alignment || {};
  const matched = Array.isArray(alignment.required_matched) ? alignment.required_matched : [];
  const partial = Array.isArray(alignment.preferred_matched) ? alignment.preferred_matched : [];
  const missing = Array.isArray(alignment.missing_requirements) ? alignment.missing_requirements : [];

  const overallScore =
    typeof data.overall_score === 'number' ? Math.round(data.overall_score * 10) / 10 : null;
  const projectedScore =
    typeof data.projected_score === 'number' ? Math.round(data.projected_score * 10) / 10 : null;

  const jdScore =
    typeof alignment.jd_match_score === 'number'
      ? Math.round(alignment.jd_match_score)
      : data.score_ledger?.role_alignment?.score ?? overallScore ?? 0;

  const skillScore = data.score_ledger?.skill_depth?.score ?? null;
  const structureScore =
    data.structure_audit?.structure_score ?? data.score_ledger?.structure_timeline?.score ?? null;
  const impactScore = data.score_ledger?.impact_execution?.score ?? null;
  const evidenceScore = data.score_ledger?.evidence_consistency?.score ?? null;
  const hygieneScore = data.score_ledger?.ocr_hygiene?.score ?? null;
  const contactScore = data.score_ledger?.contact_completeness?.score ?? null;

  const rawRecs = data.ai_intelligence?.ai_guidance?.personalized_recommendations || [];
  const recommendations = rawRecs.map((item) => {
    if (typeof item === 'string') return item;
    if (item.area && item.recommendation) return `${item.area}: ${item.recommendation}`;
    return item.recommendation || item.action || item.title || item.message || JSON.stringify(item);
  });

  const interviewPrep = data.ai_intelligence?.ai_guidance?.interview_preparation || [];
  const ragSummary = data.ai_intelligence?.ai_guidance?.rag_guidance_summary || null;
  const suggestionGains = data.projected_score_breakdown?.per_suggestion_gains || [];
  const topRoles = Array.isArray(data.inferred_profile?.top_roles) ? data.inferred_profile.top_roles : [];
  const recommendedRoles = Array.isArray(data.recommended_roles) ? data.recommended_roles : [];
  const roleAlignmentEvidence =
    data.score_ledger?.role_alignment?.evidence_used?.[0] || null;
  const resumeSignals = data.resume_detection?.signals_found ?? null;

  return {
    mode: data.mode || 'resume_only',
    overallScore,
    projectedScore,
    jdMatchScore: jdScore,
    semanticSimilarity: alignment.semantic_similarity ?? null,
    matched,
    partial,
    missing,
    inferredRole: data.inferred_profile?.likely_role || null,
    inferredConfidence: data.inferred_profile?.confidence ?? null,
    topRoles,
    recommendedRoles,
    roleAlignmentEvidence,
    estimatedYears: data.inferred_profile?.estimated_years_experience ?? null,
    resumeSignals,
    structureRating: data.structure_audit?.structure_rating || null,
    detectedSections: data.structure_audit?.detected_sections || [],
    missingSections: data.structure_audit?.missing_sections || [],
    recommendations,
    interviewPrep,
    ragSummary,
    suggestionGains,
    weightedKeywords: data.weighted_keywords || [],
    extractedEntities: data.extracted_entities || {},
    scoreLedger: data.score_ledger || {},
    breakdown: [
      {
        key: 'role_alignment',
        label: 'Role / Keyword Alignment',
        score: data.score_ledger?.role_alignment?.score ?? null,
        weight: data.score_ledger?.role_alignment?.weight ?? 0,
        note: roleAlignmentEvidence,
      },
      { key: 'skill_depth', label: 'Skill Depth', score: skillScore, weight: data.score_ledger?.skill_depth?.weight ?? 0 },
      { key: 'impact_execution', label: 'Impact & Execution', score: impactScore, weight: data.score_ledger?.impact_execution?.weight ?? 0 },
      { key: 'evidence_consistency', label: 'Evidence Consistency', score: evidenceScore, weight: data.score_ledger?.evidence_consistency?.weight ?? 0 },
      { key: 'structure_timeline', label: 'Structure & Timeline', score: structureScore, weight: data.score_ledger?.structure_timeline?.weight ?? 0 },
      { key: 'ocr_hygiene', label: 'OCR Hygiene', score: hygieneScore, weight: data.score_ledger?.ocr_hygiene?.weight ?? 0 },
      { key: 'contact_completeness', label: 'Contact Completeness', score: contactScore, weight: data.score_ledger?.contact_completeness?.weight ?? 0 },
    ],
    provider: data.ai_intelligence?.provider_status?.provider || 'internal_semantic_engine',
    fallbackActive: Boolean(data.ai_intelligence?.provider_status?.fallback_active),
  };
}

/**
 * History helper (`GET /documents` with localStorage fallback)
 */
export async function getHistory() {
  try {
    const client = createApiClient();
    const res = await client.get('/documents', { timeout: 5000 });
    if (Array.isArray(res.data)) return { items: res.data, source: 'backend' };
  } catch {
    // Expected on stateless ATSEval API or offline
  }
  return { items: getHistoryItems(), source: 'local' };
}
