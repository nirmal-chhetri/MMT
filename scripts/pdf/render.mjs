import { getDocument } from 'pdfjs-dist/build/pdf.mjs';
import { WorkerMessageHandler } from 'pdfjs-dist/build/pdf.worker.mjs';
import { PDFDocument } from 'pdf-lib';
import { archive, pages, report, result, check, serve } from './common.mjs';

// Keep the parser in this worker. Never resolve a document or its resources via URL.
globalThis.pdfjsWorker = { WorkerMessageHandler };
async function open(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = getDocument({
    data, useWasm: false, useWorkerFetch: false, disableWorkerRendering: true,
    enableXfa: false, isEvalSupported: false, useSystemFonts: true, verbosity: 0,
    maxImageSize: 24000000, canvasMaxAreaInBytes: 64000000,
    ownerDocument: { fonts: self.fonts, createElement: () => new OffscreenCanvas(1, 1) }
  });
  try {
    const doc = await task.promise;
    check(doc.numPages > 0 && doc.numPages <= 250, 'Use a PDF with 1–250 pages.');
    return doc;
  } catch (error) {
    await task.destroy();
    throw error;
  }
}

async function textOf(page) {
  const { items } = await page.getTextContent();
  return items.map(item => item.str + (item.hasEOL ? '\n' : '')).join('');
}

async function read(id, doc, files, indices, o) {
  const lines = [];
  let chars = 0;
  function append(line) {
    chars += line.length + 1;
    check(chars <= 4000000, 'Too much text. Choose fewer pages.');
    lines.push(line);
  }
  if (id === 'outline') {
    const visit = (nodes, depth) => {
      for (const item of nodes || []) {
        append('  '.repeat(depth) + item.title);
        visit(item.items, depth + 1);
      }
    };
    visit(await doc.getOutline(), 0);
  } else if (id === 'compare') {
    const other = await open(files[1]);
    try {
      for (let i = 1; i <= Math.max(doc.numPages, other.numPages); i++) {
        if (i > Math.min(doc.numPages, other.numPages)) {
          append('Page ' + i + ' exists only in file ' + (i > doc.numPages ? 2 : 1));
          continue;
        }
        const a = await doc.getPage(i), b = await other.getPage(i);
        if (await textOf(a) !== await textOf(b)) append('Page ' + i + ' differs');
        a.cleanup(); b.cleanup();
      }
      if (!lines.length) append('No differences in selectable text. Images and layout were not compared.');
    } finally { await other.loadingTask.destroy(); }
  } else for (const i of indices) {
    const page = await doc.getPage(i + 1);
    if (id === 'links' || id === 'comments') {
      for (const note of await page.getAnnotations()) {
        const value = id === 'links' ? note.url : note.contentsObj?.str;
        if (value) append('Page ' + (i + 1) + '  ' + (id === 'comments' ? (note.titleObj?.str || 'Note') + ': ' : '') + value);
      }
    } else if (id === 'runs') {
      for (const item of (await page.getTextContent()).items) {
        if (item.str) append(JSON.stringify({ page: i + 1, text: item.str, x: item.transform[4], y: item.transform[5], width: item.width }));
      }
    } else {
      const text = await textOf(page);
      if (id === 'find') {
        const pos = text.toLowerCase().indexOf(o.query.toLowerCase());
        if (pos >= 0) append('Page ' + (i + 1) + '  ' + text.slice(Math.max(0, pos - 45), pos + o.query.length + 55));
      } else if (text.trim()) append(text);
    }
    page.cleanup();
  }
  check(lines.length, id === 'text' ? 'No selectable text found. Scans may need OCR.' : 'No matching items found.');
  return id === 'runs' ? report('positions.json', '[\n' + lines.join(',\n') + '\n]')
    : report(id + '.txt', lines.join(id === 'text' ? '\n\n' : '\n'));
}

async function draw(page, scale, gray) {
  const viewport = page.getViewport({ scale });
  const w = Math.ceil(viewport.width), h = Math.ceil(viewport.height);
  check(w > 0 && h > 0 && w * h <= 12000000 && Math.max(w,h) <= 8192, 'This page is too large. Lower the resolution.');
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { alpha: false });
  await page.render({ canvas, canvasContext: ctx, viewport, intent: 'print', background: 'white' }).promise;
  if (gray) {
    const image = ctx.getImageData(0, 0, w, h);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) d[i] = d[i+1] = d[i+2] = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
    ctx.putImageData(image, 0, 0);
  }
  page.cleanup();
  return canvas;
}

async function render(id, doc, indices, o) {
  const pdf = ['compress','grayscale'].includes(id) ? await PDFDocument.create() : null;
  const zip = archive();
  let sheet, size = 0;
  if (id === 'contact') {
    check(indices.length <= 36, 'Choose up to 36 pages for a contact sheet.');
    sheet = new OffscreenCanvas(Math.min(3, indices.length) * 320, Math.ceil(indices.length / 3) * 420);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#e9edf3';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
  }
  for (const [index, i] of indices.entries()) {
    const page = await doc.getPage(i + 1);
    const { width, height } = page.getViewport({ scale: 1 });
    const scale = sheet ? Math.min(300 / width, 380 / height) : +o.dpi / 72;
    const canvas = await draw(page, scale, id === 'grayscale' || o.color === 'Grayscale');
    if (sheet) {
      const ctx = sheet.getContext('2d');
      const x = (index % 3) * 320, y = Math.floor(index / 3) * 420;
      ctx.drawImage(canvas, x + (320 - canvas.width) / 2, y + 10);
      ctx.fillStyle = '#263450'; ctx.font = '14px sans-serif';
      ctx.fillText(String(i + 1), x + 12, y + 409);
    } else {
      const type = 'image/' + (pdf ? 'jpeg' : (o.format || 'PNG').toLowerCase());
      const blob = await canvas.convertToBlob({ type, quality: o.quality ? o.quality / 100 : 0.92 });
      check(blob.type === type, 'Image format unavailable in this browser. Try PNG.');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      size += bytes.length;
      check(size <= 60000000, 'Output too large. Reduce resolution or select fewer pages.');
      if (pdf) {
        const image = await pdf.embedJpg(bytes);
        pdf.addPage([width, height]).drawImage(image, { width, height });
      } else {
        const name = 'page-' + (i + 1) + '.' + type.slice(6);
        if (indices.length === 1) return result(name, bytes, type);
        zip.add(String(index + 1).padStart(3, '0') + '-' + name, bytes);
      }
    }
    canvas.width = 1;
  }
  if (sheet) return { name: 'contact-sheet.png', blob: await sheet.convertToBlob() };
  return pdf ? result(id + '.pdf', await pdf.save()) : zip.finish('images');
}

serve(async (id, files, o) => {
  const doc = await open(files[0]);
  try {
    const indices = pages(o.page || o.pages, doc.numPages);
    return await (['export','view','contact','compress','grayscale'].includes(id)
      ? render(id, doc, indices, o) : read(id, doc, files, indices, o));
  } finally { await doc.loadingTask.destroy(); }
});
