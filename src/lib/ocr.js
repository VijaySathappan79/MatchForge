import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Tesseract from 'tesseract.js';
import { getFileCategory } from './utils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const OCR_LANGUAGES = [
  { code: 'eng', label: 'English', apiLocale: 'en' },
  { code: 'hin', label: 'Hindi', apiLocale: 'en' },
  { code: 'spa', label: 'Spanish', apiLocale: 'es' },
  { code: 'fra', label: 'French', apiLocale: 'fr' },
  { code: 'deu', label: 'German', apiLocale: 'de' },
  { code: 'por', label: 'Portuguese', apiLocale: 'en' },
];

export async function getPdfDocument(file) {
  const buffer = await file.arrayBuffer();
  return pdfjsLib.getDocument({ data: buffer }).promise;
}

export async function renderPdfPage(fileOrDoc, pageNumber = 1, scale = 1.4) {
  const pdfDoc =
    typeof fileOrDoc.getPage === 'function' ? fileOrDoc : await getPdfDocument(fileOrDoc);
  const clamped = Math.max(1, Math.min(pageNumber, pdfDoc.numPages));
  const page = await pdfDoc.getPage(clamped);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  await page.render({ canvasContext: context, viewport }).promise;
  return {
    dataUrl: canvas.toDataURL('image/png'),
    canvas,
    width: canvas.width,
    height: canvas.height,
    totalPages: pdfDoc.numPages,
    pageNumber: clamped,
  };
}

export async function extractTextFromImage(fileOrCanvas, { language = 'eng', onProgress } = {}) {
  onProgress?.({ progress: 5, status: 'Initializing Tesseract OCR engine...' });
  const result = await Tesseract.recognize(fileOrCanvas, language, {
    logger: (m) => {
      if (m.status && typeof m.progress === 'number') {
        const pct = Math.round(m.progress * 100);
        const label = m.status.charAt(0).toUpperCase() + m.status.slice(1);
        onProgress?.({ progress: pct, status: `${label} — ${pct}%` });
      }
    },
  });

  const text = (result?.data?.text || '').trim();
  const confidence = Math.round(result?.data?.confidence || 0);
  return {
    text,
    confidence,
    engine: 'tesseract.js',
    pages: 1,
  };
}

/**
 * Reconstruct clean text lines from PDF.js textContent items using
 * actual X/Y coordinates and item widths so word boundaries are preserved
 * and hyphenated line wraps are joined cleanly.
 */
function reconstructPdfLines(items = []) {
  const positioned = items
    .filter((item) => 'str' in item && typeof item.str === 'string' && item.str.length > 0)
    .map((item) => ({
      str: item.str,
      x: item.transform?.[4] ?? 0,
      y: item.transform?.[5] ?? 0,
      w: item.width ?? 0,
      h: Math.max(8, Math.abs(item.height || item.transform?.[3] || item.transform?.[0] || 10)),
      hasEOL: Boolean(item.hasEOL),
    }));

  if (!positioned.length) return '';

  const lines = [];
  let current = [];
  let last = null;

  const flushLine = () => {
    if (!current.length) return;
    const text = current.join('').replace(/[ \t]{2,}/g, ' ').trim();
    if (text) lines.push(text);
    current = [];
  };

  for (const item of positioned) {
    if (!last) {
      current.push(item.str);
      last = item;
      if (item.hasEOL) {
        flushLine();
        last = null;
      }
      continue;
    }

    const sameLine = Math.abs(item.y - last.y) <= Math.max(3, last.h * 0.45);
    if (!sameLine) {
      flushLine();
      current.push(item.str);
    } else {
      const gap = item.x - (last.x + last.w);
      const lastEndsSpace = /\s$/.test(last.str);
      const curStartsSpace = /^\s/.test(item.str);
      // Insert a single space when gap is a genuine word boundary
      if (!lastEndsSpace && !curStartsSpace && gap > last.h * 0.14) {
        current.push(' ');
      }
      current.push(item.str);
    }

    last = item;
    if (item.hasEOL) {
      flushLine();
      last = null;
    }
  }
  flushLine();

  return (
    lines
      .join('\n')
      // Repair hyphenated line wraps like "develop-\nment"
      .replace(/([A-Za-z])-\n([a-z])/g, '$1$2')
      // Normalize non-breaking spaces and excessive blanks
      .replace(/\u00a0/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/**
 * Detect PDFs whose embedded text layer drops spaces (glued long words)
 * so we can automatically fall back to Tesseract.js canvas OCR.
 */
function hasGluedPdfText(text = '') {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 15) return false;
  const longGlued = words.filter((w) => w.length >= 26 && !/^https?:\/\//i.test(w) && !w.includes('/')).length;
  return longGlued >= 2 || longGlued / words.length > 0.08;
}

export async function extractTextFromPdf(file, { language = 'eng', onProgress } = {}) {
  onProgress?.({ progress: 5, status: 'Loading PDF document...' });
  const pdfDoc = await getPdfDocument(file);
  const totalPages = pdfDoc.numPages;
  const pageTexts = [];
  let ocrPagesUsed = 0;
  let totalConfidence = 0;

  try {
    for (let p = 1; p <= totalPages; p += 1) {
      const basePct = Math.round(((p - 1) / totalPages) * 100);
      onProgress?.({
        progress: Math.max(5, Math.min(99, basePct)),
        status: `Reading page ${p} of ${totalPages}...`,
      });

      const page = await pdfDoc.getPage(p);
      const content = await page.getTextContent();
      const reconstructed = reconstructPdfLines(content.items);
      const glued = hasGluedPdfText(reconstructed);

      if (reconstructed.length >= 25 && !glued) {
        pageTexts.push(reconstructed);
        totalConfidence += 98;
      } else {
        // Scanned or glued-font PDF page: render to crisp canvas and run Tesseract.js OCR
        ocrPagesUsed += 1;
        onProgress?.({
          progress: Math.max(5, Math.min(99, basePct)),
          status: glued
            ? `Cleaning merged PDF spacing — OCR page ${p} of ${totalPages}...`
            : `Scanned page detected — OCR page ${p} of ${totalPages}...`,
        });
        const rendered = await renderPdfPage(pdfDoc, p, 2.2);
        const ocr = await extractTextFromImage(rendered.canvas, {
          language,
          onProgress: (sub) => {
            const overall = Math.min(99, Math.round(basePct + sub.progress / totalPages));
            onProgress?.({
              progress: overall,
              status: `Recognizing page ${p} of ${totalPages} — ${sub.progress}%`,
            });
          },
        });
        // Prefer OCR if it yielded clean text, otherwise fall back to reconstructed text
        const chosen = ocr.text.length >= 25 ? ocr.text : reconstructed;
        pageTexts.push(chosen);
        totalConfidence += chosen === ocr.text ? ocr.confidence || 0 : 88;
      }
    }
  } finally {
    try {
      await pdfDoc.destroy();
    } catch {
      // ignore cleanup errors
    }
  }

  onProgress?.({ progress: 100, status: `Completed ${totalPages} page${totalPages > 1 ? 's' : ''}` });

  const combined = pageTexts
    .map((t, i) => (totalPages > 1 ? `--- Page ${i + 1} ---\n${t}` : t))
    .join('\n\n')
    .trim();

  if (!combined) {
    throw new Error('No readable text could be extracted from this PDF. Try uploading a sharper image scan.');
  }

  return {
    text: combined,
    confidence: totalPages ? Math.round(totalConfidence / totalPages) : 0,
    engine: ocrPagesUsed > 0 ? 'pdfjs+tesseract.js' : 'pdfjs-layout',
    pages: totalPages,
  };
}

/**
 * Robust browser-native DOCX extractor using the ZIP Central Directory.
 * Correctly handles DOCX files generated by Word, Google Docs, and LibreOffice
 * (including entries with data-descriptor flag 0x08 where local compressedSize is 0).
 */
export async function extractTextFromDocx(file, { onProgress } = {}) {
  onProgress?.({ progress: 15, status: 'Locating DOCX document structure...' });
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  // Locate End of Central Directory (EOCD) signature PK\x05\x06 (0x06054b50)
  let eocdOffset = -1;
  const searchStart = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= searchStart; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  let entryInfo = null;
  const decoder = new TextDecoder('utf-8');

  if (eocdOffset >= 0) {
    const cdSize = view.getUint32(eocdOffset + 12, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let ptr = cdOffset;
    const cdEnd = Math.min(buf.length, cdOffset + cdSize);

    while (ptr + 46 <= cdEnd) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break; // Central Dir PK\x01\x02
      const compression = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const name = decoder.decode(buf.slice(ptr + 46, ptr + 46 + nameLen));

      if (name === 'word/document.xml') {
        entryInfo = { compression, compressedSize, localOffset };
        break;
      }
      ptr += 46 + nameLen + extraLen + commentLen;
    }
  }

  // Fallback: walk local file headers linearly if EOCD wasn't found
  if (!entryInfo) {
    let offset = 0;
    while (offset + 30 <= buf.length) {
      if (view.getUint32(offset, true) !== 0x04034b50) break;
      const compression = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const name = decoder.decode(buf.slice(offset + 30, offset + 30 + nameLen));
      if (name === 'word/document.xml') {
        entryInfo = { compression, compressedSize, localOffset: offset };
        break;
      }
      if (compressedSize === 0) break;
      offset = offset + 30 + nameLen + extraLen + compressedSize;
    }
  }

  if (!entryInfo) {
    throw new Error('Could not find word/document.xml inside this DOCX file. Try saving as PDF.');
  }

  const localNameLen = view.getUint16(entryInfo.localOffset + 26, true);
  const localExtraLen = view.getUint16(entryInfo.localOffset + 28, true);
  const dataStart = entryInfo.localOffset + 30 + localNameLen + localExtraLen;
  const payload = buf.slice(dataStart, dataStart + entryInfo.compressedSize);

  onProgress?.({ progress: 55, status: 'Decompressing DOCX content...' });
  let xmlText = '';
  if (entryInfo.compression === 0) {
    xmlText = decoder.decode(payload);
  } else if (entryInfo.compression === 8 && typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(payload);
    writer.close();
    xmlText = await new Response(ds.readable).text();
  } else {
    throw new Error('Unsupported DOCX compression method in this browser. Try PDF format.');
  }

  onProgress?.({ progress: 80, status: 'Formatting paragraphs...' });
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Could not parse DOCX XML content. Try exporting as PDF.');
  }

  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const lines = [];
  for (const p of paragraphs) {
    const walker = xmlDoc.createTreeWalker(p, NodeFilter.SHOW_ELEMENT);
    let line = '';
    let node = walker.nextNode();
    while (node) {
      const tag = node.tagName;
      if (tag === 'w:t') line += node.textContent || '';
      else if (tag === 'w:tab') line += ' ';
      else if (tag === 'w:br' || tag === 'w:cr') line += '\n';
      node = walker.nextNode();
    }
    const cleaned = line
      .split('\n')
      .map((part) => part.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
    if (cleaned) lines.push(cleaned);
  }

  const text = lines.join('\n').trim();
  if (!text) {
    throw new Error('No readable text found in this DOCX file. If it contains scanned images, export as PDF or PNG.');
  }

  onProgress?.({ progress: 100, status: 'DOCX extracted' });
  return {
    text,
    confidence: 99,
    engine: 'docx-xml',
    pages: 1,
  };
}

export async function extractTextFromFile(file, options = {}) {
  const category = getFileCategory(file);
  if (category === 'pdf') return extractTextFromPdf(file, options);
  if (category === 'image') return extractTextFromImage(file, options);
  if (category === 'docx') return extractTextFromDocx(file, options);
  throw new Error('Only PDF, DOCX, and image files (PNG, JPG, WEBP) are supported.');
}
