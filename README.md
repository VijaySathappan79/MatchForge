# MatchForge

Swiss Modernist recruitment intelligence and document analytics frontend powered by **ATSEval**, coordinate-aware client-side OCR (**PDF.js** + **Tesseract.js**), and five free-tier AI insight engines.

## Features
- **Document & Scan OCR**: Accepts `.pdf`, `.docx`, `.png`, `.jpg`, `.jpeg`, `.webp` (max 10 MB) with drag-and-drop and `Ctrl+V` clipboard image paste.
- **ATSEval Integration**: Seven-axis weighted evaluation ledger, recommended career roles, interactive resume overview with persistent review notes, and full API analytics breakdown.
- **AI ATS Verifier**: Cross-checks ATS compatibility, parseability, section structure, and keyword indexing with automatic multi-model fallback.
- **Five Distinct AI Insight Lenses**: Gemini, GPT-OSS (Groq), Qwen 3.8 (Groq), OpenRouter Free, and NVIDIA NIM — each with unique structured output, watermark, and brand symbol.
- **Swiss Motion System**: Session-once splash screen, animated score count-ups, GPU-composited axis meters, reduced-motion support, and draggable/throwable **ForgeCat** companion.

## Local Development

```bash
npm install
cp .env.example .env
# Add your free-tier API keys to .env (never commit .env)
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel (Recommended)

This repository includes [vercel.json](vercel.json) with SPA routing, security headers, and a `/nvidia-proxy` rewrite so NVIDIA NIM calls work without CORS issues in production.

1. Push this repository to GitHub (confirm `.env` is ignored).
2. Import the repo in [Vercel](https://vercel.com/new) (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Add these environment variables in **Project Settings → Environment Variables**:
   - `VITE_API_BASE_URL` (`https://atseval.onrender.com`)
   - `VITE_GEMINI_API_KEY`
   - `VITE_GROQ_API_KEY`
   - `VITE_OPENROUTER_API_KEY`
   - `VITE_NVIDIA_API_KEY`
4. Click **Deploy**.

> **Note:** Never commit `.env` or hardcode API keys in source files.
