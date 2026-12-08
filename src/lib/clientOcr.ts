'use client';

export interface ClientOcrWord {
  text: string;
  conf: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface ClientOcrPagePayload {
  width: number;
  height: number;
  words: ClientOcrWord[];
}

/**
 * Runs Tesseract.js v7 Spatial Bounding-Box OCR directly in the user's browser WebAssembly worker!
 * Why this is critical for Vercel / Netlify / Serverless production:
 *   - Vercel Hobby serverless functions have cold-start CPU/network limits where downloading `eng.traineddata`
 *     inside AWS Lambda causes 504 FUNCTION_INVOCATION_TIMEOUT.
 *   - Running WASM OCR in the browser uses the visitor's multi-core laptop/phone CPU (~1.5s), caches `eng.traineddata`
 *     in IndexedDB automatically, and sends a tiny ~4KB JSON word-coordinate payload to `/api/clone-format` or `/api/parse-pdf`!
 */
export async function runBrowserSpatialOcr(files: File[]): Promise<ClientOcrPagePayload[]> {
  const Tesseract = await import('tesseract.js');
  const worker = await Tesseract.createWorker('eng', 1);
  const pages: ClientOcrPagePayload[] = [];

  try {
    for (const file of files) {
      // Measure exact image pixel dimensions via browser ImageBitmap / HTMLImageElement
      let imgW = 0;
      let imgH = 0;
      try {
        if (typeof createImageBitmap === 'function') {
          const bmp = await createImageBitmap(file);
          imgW = bmp.width;
          imgH = bmp.height;
          bmp.close();
        }
      } catch {
        // fallback below
      }

      const res = await worker.recognize(file, {}, { blocks: true });
      const blocks = res?.data?.blocks || [];

      if (!imgW || !imgH) {
        imgW = 900;
        imgH = 1270;
        for (const b of blocks) {
          if (b.bbox) {
            if (b.bbox.x1 > imgW) imgW = b.bbox.x1;
            if (b.bbox.y1 > imgH) imgH = b.bbox.y1;
          }
        }
      }

      const words: ClientOcrWord[] = [];
      for (const b of blocks) {
        for (const p of b.paragraphs || []) {
          for (const l of p.lines || []) {
            for (const w of l.words || []) {
              const txt = String(w.text || '').trim();
              if (!txt) continue;
              words.push({
                text: txt,
                conf: Number(w.confidence ?? 80),
                x0: Number(w.bbox?.x0 || 0),
                x1: Number(w.bbox?.x1 || 0),
                y0: Number(w.bbox?.y0 || 0),
                y1: Number(w.bbox?.y1 || 0),
              });
            }
          }
        }
      }

      pages.push({ width: imgW, height: imgH, words });
    }
  } finally {
    await worker.terminate();
  }

  return pages;
}
