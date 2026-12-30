// A local text reader, not a booking engine. Raw PDF bytes/text never leave this module through network requests.
import * as pdfjs from './lib/pdfjs/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./lib/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
export const PDF_LIMITS = Object.freeze({ bytes: 10 * 1024 * 1024, pages: 20, chars: 16000, timeout: 30000 });
export function pdfItemsToText(items) {
  const lines = [];
  let line = '', y = null;
  const flush = () => { if (line.trim()) lines.push(line.trim()); line = ''; y = null; };
  for (const item of items || []) {
    if (typeof item.str !== 'string') continue;
    const value = item.str.replace(/[\r\n\s]+/g, ' ').trim();
    const iy = Array.isArray(item.transform) ? item.transform[5] : null;
    if (line && y != null && iy != null && Math.abs(y - iy) > Math.max(2, (item.height || 8) * .5)) flush();
    if (value) { line += (line ? ' ' : '') + value; if (iy != null) y = iy; }
    if (item.hasEOL) flush();
  }
  flush();
  return lines.join('\n');
}
export async function readReservationPDF(bytes, { onProgress = () => {}, recognizePage, signal } = {}) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > PDF_LIMITS.bytes) throw new Error('Elige un PDF de hasta 10 MB.');
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Error('El archivo no es un PDF válido.');
  if (signal?.aborted) throw new Error('Lectura cancelada.');
  let timedOut = false, stopped = false;
  // Only byte input; no URL, XFA, embedded scripting, remote fonts, or web/wasm asset loading is needed for text.
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false, useWasm: false, useWorkerFetch: false, stopAtErrors: true });
  const abort = () => { stopped = true; task.destroy().catch(() => {}); };
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { timedOut = true; abort(); }, recognizePage ? 180000 : PDF_LIMITS.timeout);
  const parts = []; let chars = 0, blankPages = 0, ocrPages = 0, ocrLowConfidence = false;
  try {
    const doc = await task.promise;
    if (doc.numPages > PDF_LIMITS.pages) throw new Error('El PDF supera las 20 páginas. Separa las páginas de esta reserva e inténtalo de nuevo.');
    for (let i = 1; i <= doc.numPages; i++) {
      if (stopped) throw new Error('Lectura cancelada.');
      const page = await doc.getPage(i);
      const tc = await page.getTextContent({ includeMarkedContent: false });
      let text = pdfItemsToText(tc.items);
      if (!text.trim() && recognizePage) {
        if (ocrPages >= 5) throw new Error('El PDF supera el límite de 5 páginas escaneadas. Separa una reserva e inténtalo de nuevo.');
        ocrPages++;
        const result = await recognizePage(page, i, doc.numPages);
        if (stopped || signal?.aborted) throw new Error('Lectura cancelada.');
        text = String(result?.text || '').trim();
        if (text && Number(result?.confidence || 0) < 80) ocrLowConfidence = true;
      }
      if (!text.trim()) blankPages++;
      else {
        chars += text.length + 1;
        if (chars > PDF_LIMITS.chars) throw new Error('El PDF contiene demasiado texto. Separa las páginas de una sola reserva (máximo 16.000 caracteres).');
        parts.push(text);
      }
      page.cleanup();
      onProgress(i, doc.numPages);
    }
    if (!parts.length) throw new Error(recognizePage ? 'No se ha reconocido texto. Prueba con un documento más nítido o escribe los datos manualmente.' : 'No se ha encontrado texto seleccionable. Puede ser un PDF escaneado: activa OCR o escribe los datos manualmente.');
    return { text: parts.join('\n'), pages: doc.numPages, blankPages, ocrPages, ocrLowConfidence };
  } catch (err) {
    if (timedOut) throw new Error('La lectura ha tardado demasiado. Prueba con un PDF más pequeño o introduce los datos manualmente.');
    if (signal?.aborted || stopped) throw new Error('Lectura cancelada.');
    if (err?.name === 'PasswordException') throw new Error('Este PDF está protegido con contraseña. Usa una copia desbloqueada o introduce los datos manualmente.');
    if (err?.name === 'InvalidPDFException') throw new Error('No se pudo abrir el PDF. Comprueba que el archivo no esté dañado.');
    // Errors from PDF.js can contain document content; do not display or record their details.
    if (err?.name === 'Error' && /^(El PDF|No se ha encontrado|El OCR|El documento|No se ha reconocido)/.test(err.message || '')) throw err;
    throw new Error('No se pudo leer el texto del PDF. Prueba con una confirmación de texto seleccionable o introduce los datos manualmente.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
    await task.destroy().catch(() => {});
  }
}
