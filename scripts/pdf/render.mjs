import { getDocument } from 'pdfjs-dist/build/pdf.mjs';
import { WorkerMessageHandler } from 'pdfjs-dist/build/pdf.worker.mjs';
import { PDFDocument, PDFPage, PDFHexString, PDFString, PDFName, StandardFonts, degrees } from 'pdf-lib';
import { summarize } from './summary.mjs';
import { createFields, formData, widgets } from './forms.mjs';
import { exportText, slides } from './output.mjs';
import { embedded, exportBitmap } from './bitmap.mjs';
import { sheets } from './sheets.mjs';
import { archive, pages, report, result, check, serve, tracked } from './common.mjs';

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
  const convert = ['word','excel','odt','ods','epub','rtf','html','markdown'].includes(id);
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
      for await (const i of tracked(Math.max(doc.numPages,other.numPages))) {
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
  } else for await (const i of tracked(indices)) {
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
      } else if (convert || id === 'summary' || text.trim()) append(text);
    }
    page.cleanup();
  }
  if (id === 'summary') return report('summary.txt',summarize(lines,indices));
  if (convert) return exportText(id, lines);
  check(lines.length, id === 'text' ? 'No selectable text found. Scans may need OCR.' : 'No matching items found.');
  return id === 'runs' ? report('positions.json', '[\n' + lines.join(',\n') + '\n]')
    : report(id + '.txt', lines.join(id === 'text' ? '\n\n' : '\n'));
}

async function draw(page, scale, gray) {
  const viewport = page.getViewport({ scale });
  const w = Math.ceil(viewport.width), h = Math.ceil(viewport.height);
  check(w > 0 && h > 0 && w * h <= 12000000 && Math.max(w,h) <= 8192, 'This page is too large. Lower the resolution.');
  const canvas = new OffscreenCanvas(w, h);
  // Keep pixels readable for Safari's PNG and JPEG encoders.
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  await page.render({ canvas, canvasContext: ctx, viewport, intent: 'print', background: 'white' }).promise;
  if (gray) {
    // Keep pixel readbacks below 8 MiB even at the maximum page width.
    for (let y=0; y<h; y+=256) {
      const image = ctx.getImageData(0, y, w, Math.min(256,h-y));
      const d = image.data;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i+1] = d[i+2] = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
      ctx.putImageData(image, 0, y);
    }
  }
  page.cleanup();
  return canvas;
}

function rectangles(raw, pages) {
  return raw.trim().split(/\r?\n/).map((line,i) => {
    const parts = line.split(',');
    const [page,x,y,w,h] = parts.map(Number);
    check(parts.length === 5 && parts.every(p => p.trim() && Number.isFinite(+p)) &&
      Number.isInteger(page) && page >= 1 && page <= pages && x >= 0 && y >= 0 && w > 0 && h > 0 &&
      x+w <= 100.00000001 && y+h <= 100.00000001, 'Check page and bounds on line ' + (i+1));
    return {page,x,y,w,h};
  });
}

function transform(canvas,id,o,regions,page) {
  const {width:w,height:h} = canvas;
  if (id === 'redact') {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    for (const r of regions.filter(r => r.page === page)) {
      // Cover partial edge pixels even when preview and output round differently.
      const x = Math.floor(r.x*w/100)-1, y = Math.floor(r.y*h/100)-1;
      ctx.fillRect(x,y,Math.ceil((r.x+r.w)*w/100)+1-x,Math.ceil((r.y+r.h)*h/100)+1-y);
    }
    return canvas;
  }
  if (!['straighten','invert','adjust'].includes(id)) return canvas;
  const out = new OffscreenCanvas(w,h), ctx = out.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,w,h);
  ctx.translate(w/2,h/2);
  if (id === 'straighten') {
    // Overrides use source page numbers, even in reversed or repeated ranges.
    const tilt = Number(o.angles?.[page - 1] ?? o.tilt);
    check(Number.isInteger(tilt) && Math.abs(tilt) <= 150, 'Choose an angle from −15° to 15°.');
    ctx.rotate(tilt * Math.PI / 1800);
  } else {
    check('filter' in ctx, 'Color filters are unavailable in this browser.');
    ctx.filter = id === 'invert' ? 'invert(100%)' :
      'brightness(' + o.brightness + '%) contrast(' + o.contrast + '%) saturate(' + o.saturation + '%)';
  }
  ctx.drawImage(canvas,-w/2,-h/2);
  canvas.width = 1;
  return out;
}

async function render(id, doc, indices, o) {
  const regions = id === 'redact' ? rectangles(o.regions,doc.numPages) : [];
  const deck = ['powerpoint','odp'].includes(id) ? [] : null;
  const pdf = ['compress','grayscale','redact','rasterize','straighten','adjust','invert'].includes(id) ? await PDFDocument.create() : null;
  const zip = archive();
  let sheet, columns, size = 0;
  if (id === 'contact') {
    check(indices.length <= 36, 'Choose up to 36 pages for a contact sheet.');
    check([2,3,4,5,6].includes(+o.columns),'Choose 2–6 columns.');
    columns = Math.min(+o.columns,indices.length);
    sheet = new OffscreenCanvas(columns*320, Math.ceil(indices.length/columns)*420);
    const ctx = sheet.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle = o.background==='White'?'white':'#e9edf3';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
  }
  for await (const [index,i] of tracked(indices,'page',true)) {
    const page = await doc.getPage(i + 1);
    const { width, height } = page.getViewport({ scale: 1 });
    const turn = sheet ? o.turns[index] : 0;
    const scale = sheet ? turn%180 ? Math.min(380/width,300/height) : Math.min(300/width,380/height) : +o.dpi / 72;
    const canvas = transform(await draw(page, scale, id === 'grayscale' || o.color === 'Grayscale'),id,o,regions,i+1);
    if (sheet) {
      const ctx = sheet.getContext('2d');
      const x = (index%columns)*320, y = Math.floor(index/columns)*420;
      ctx.save();
      ctx.translate(x+160,y+(o.labels==='None'?210:200));
      ctx.rotate(turn*Math.PI/180);
      ctx.drawImage(canvas,-canvas.width/2,-canvas.height/2);
      ctx.restore();
      if (o.labels!=='None') {
        ctx.fillStyle = '#263450'; ctx.font = '16px sans-serif';
        ctx.fillText(String(o.labels==='Position'?index+1:i+1),x+12,y+409);
      }
    } else {
      const type = 'image/' + (pdf || deck ? 'jpeg' : (o.format || 'PNG').toLowerCase());
      const blob = o.raster ? await exportBitmap(canvas,o.raster) : await canvas.convertToBlob({ type, quality: o.quality ? o.quality / 100 : 0.92 });
      if (o.raster) {
        const name = 'page-' + (i+1) + '.' + o.raster.toLowerCase();
        if(indices.length===1)return {name,blob};
        zip.add((index+1)+'-'+name,new Uint8Array(await blob.arrayBuffer()));
        canvas.width=1;
        continue;
      }
      check(blob.type === type, 'Image format unavailable in this browser. Try PNG.');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      size += bytes.length;
      check(size <= 60000000, 'Output too large. Reduce resolution or select fewer pages.');
      if (deck) deck.push({bytes,width,height});
      else if (pdf) {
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
  if (deck) return slides(id,deck);
  if (sheet) return {name:'contact-sheet.png',blob:await sheet.convertToBlob(),width:sheet.width,height:sheet.height};
  return pdf ? result(id + '.pdf', await pdf.save()) : zip.finish('images');
}

// Use the same visible page as the preview, including any existing crop,
// page rotation, offset media box and UserUnit. Preserve the content streams.
async function crop(file, doc, indices, o) {
  const {left,top,right,bottom} = o;
  check([left,top,right,bottom].every(v => Number.isFinite(v) && v >= 0), 'Enter nonnegative margins.');
  const output = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  check(output.getPageCount() === doc.numPages, 'Unable to match the preview pages.');
  for await (const i of tracked([...new Set(indices)])) {
    const page = await doc.getPage(i+1);
    const view = page.getViewport({scale:1});
    const x = view.width-right, y = view.height-bottom;
    check(x-left >= 1 && y-top >= 1, 'Reduce margins to leave at least 1 pt on page '+(i+1)+'.');
    const [x1,y1] = view.convertToPdfPoint(left,top);
    const [x2,y2] = view.convertToPdfPoint(x,y);
    output.getPage(i).setCropBox(Math.min(x1,x2), Math.min(y1,y2), Math.abs(x2-x1), Math.abs(y2-y1));
    page.cleanup();
  }
  return result('crop.pdf', await output.save());
}

async function sign(file, doc, {ink,marks}) {
  const output = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  check(output.getPageCount() === doc.numPages && marks.length, 'Check the selected pages.');
  const image = await output.embedPng(ink);
  for await (const {page,x,y,w,h} of tracked(marks,'signature')) {
    check(Number.isInteger(page) && page>=1 && page<=doc.numPages &&
      [x,y,w,h].every(Number.isFinite) && x>=0 && y>=0 && w>0 && h>0 &&
      x+w<=1.000001 && y+h<=1.000001, 'Keep signatures inside the page.');
    const view = (await doc.getPage(page)).getViewport({scale:1});
    // PDF images start at the bottom left. Map the displayed axes back to
    // page space so rotated and already cropped pages match the preview.
    const [left,bottom] = view.convertToPdfPoint(x*view.width,(y+h)*view.height);
    const [right,base] = view.convertToPdfPoint((x+w)*view.width,(y+h)*view.height);
    const width = Math.hypot(right-left,base-bottom);
    output.getPage(page-1).drawImage(image,{x:left,y:bottom,width,
      height:width*image.height/image.width,rotate:degrees(view.rotation)});
  }
  return result('signed.pdf',await output.save());
}

// Positions are fractions of the visible, rotated page. Refit each mark
// against that page's dimensions before converting its baseline to PDF space.
async function pageMarks(file, doc, id, indices, o) {
  const out = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  check(out.getPageCount()===doc.numPages, 'Check the PDF page count.');
  const font = await out.embedFont(StandardFonts.Helvetica);
  const angle = +o.angle || 0;
  const c = Math.cos(angle*Math.PI/180), s = Math.sin(angle*Math.PI/180);
  const opacity = id==='watermark' ? +o.opacity/100 : 1;
  const keys = id==='headers' ? ['header','footer'] : [id==='number'?'number':'label'];
  for await (const [index,i] of tracked([...new Set(indices)],'page',true)) {
    const view = (await doc.getPage(i+1)).getViewport({scale:1});
    const {width,height} = view;
    for (const key of keys) {
      const text = key==='number' ? String(+o.start+index) : o[key];
      if (!text) continue;
      // Standard font drawText emits individual glyph advances without kerning.
      const len = [...text].reduce((n,ch)=>n+font.widthOfTextAtSize(ch,1),0);
      // Helvetica reaches .931 em above the baseline, which sits .32 em
      // below center. Allow .625 em each way, including after rotation.
      const w = c*len+Math.abs(s)*1.25, h = Math.abs(s)*len+c*1.25;
      const pt = Math.min(+o.size,.9*width/w,.9*height/h);
      const dx = w*pt/2, dy = h*pt/2;
      const at = o.positions[key];
      const edge = key==='header'?'Top':key==='footer'?'Bottom':o.place;
      let cx = at ? at[0]*width : o.place==='Left'?20+dx:o.place==='Right'?width-20-dx:width/2;
      let cy = at ? at[1]*height : edge==='Top'?20+dy:edge==='Bottom'?height-20-dy:height/2;
      cx = Math.max(dx,Math.min(width-dx,cx));
      cy = Math.max(dy,Math.min(height-dy,cy));
      const [x,y] = view.convertToPdfPoint(cx+pt*(s*.32-c*len/2),cy+pt*(c*.32+s*len/2));
      out.getPage(i).drawText(text,{x,y,font,size:pt/view.userUnit,rotate:degrees(view.rotation+angle),opacity});
    }
  }
  return result(id+'.pdf',await out.save());
}

// Each annotation has its own printable appearance in unrotated PDF space.
// Only the text appearance uses a bitmap, keeping browser font shapes intact.
async function annotate(file, doc, notes) {
  const out = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  check(out.getPageCount()===doc.numPages && notes.length, 'Check your annotations.');
  const ctx = out.context;
  const num = v => {
    check(Number.isFinite(v),'Invalid annotation position.');
    return v.toFixed(6);
  };
  for await (const n of tracked(notes,'annotation')) {
    const view = (await doc.getPage(n.page)).getViewport({scale:1});
    const point = (x,y)=>view.convertToPdfPoint(x,y);
    const [a,b] = point(n.x,n.y), [c,d] = point(n.x+n.w,n.y+n.h);
    const rect = [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];
    const [x,y,r,t] = rect;
    const props = {Type:'Annot',Rect:rect,F:4,Border:[0,0,0]};
    const resources = {};
    let ops;
    if (n.kind==='Text') {
      const image = await out.embedPng(n.png);
      resources.XObject = {Note:image.ref};
      const [u,v] = point(n.x,n.y+n.h);
      const matrix = [c-u,d-v,a-u,b-v,u,v].map(num).join(' ');
      ops = matrix+' cm /Note Do';
      Object.assign(props,{Subtype:'FreeText',Contents:PDFHexString.fromText(n.text),
        DA:PDFString.of('/Helv '+num(n.size/view.userUnit)+' Tf 0.08 0.22 0.62 rg')});
    } else if (n.kind==='Highlight') {
      props.Subtype = 'Highlight';
      props.QuadPoints = [x,t,r,t,x,y,r,y];
      props.C = [1,.82,0];
      resources.ExtGState = {Shade:{Type:'ExtGState',ca:.45,BM:'Multiply'}};
      ops = '/Shade gs 1 .82 0 rg '+[x,y,r-x,t-y].map(num).join(' ')+' re f';
    } else {
      const path = n.points.map(([px,py])=>point(px,py));
      const width = n.size/view.userUnit;
      Object.assign(props,{Subtype:'Ink',InkList:[path.flat()],C:[.78,.1,.18],BS:{W:width,S:'S'}});
      ops = '.78 .1 .18 RG 1 J 1 j '+num(width)+' w '+
        path.map((p,i)=>p.map(num).join(' ')+(i?' l':' m')).join(' ')+' S';
    }
    const stream = ctx.flateStream('q '+ops+' Q',{Type:'XObject',Subtype:'Form',BBox:rect,Resources:resources});
    props.AP = {N:ctx.register(stream)};
    out.getPage(n.page-1).node.addAnnot(ctx.register(ctx.obj(props)));
  }
  return result('annotated.pdf',await out.save());
}

async function formDocument(file) {
  const pdf = await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
  check(!pdf.catalog.getAcroForm()?.dict.has(PDFName.of('XFA')), 'XFA forms are unsupported. Choose a standard PDF form.');
  return pdf;
}

serve(async (id, files, o) => {
  if (id === 'fill') {
    const pdf = await formDocument(files[0]);
    formData(pdf,o);
    return result('filled.pdf',await pdf.save());
  }
  if (id === 'organize') {
    const src = await PDFDocument.load(await files[0].arrayBuffer(), {updateMetadata:false});
    const order = pages(o.pages,src.getPageCount());
    const out = await PDFDocument.create();
    const unique = [...new Set(order)];
    const copies = await out.copyPages(src,unique);
    for await (const [i,index] of tracked(order,'page',true)) {
      // Each occurrence needs independent rotation, even for repeated pages.
      const node = copies[unique.indexOf(index)].node.clone();
      const page = PDFPage.of(node,out.context.register(node),out);
      const turn = o.turns[i];
      check([0,90,180,270].includes(turn), 'Check the page rotation.');
      page.setRotation(degrees((page.getRotation().angle+turn)%360));
      out.addPage(page);
    }
    return result('organized.pdf',await out.save());
  }
  if (['nup','booklet','resize'].includes(id)) return sheets(files[0],id,o);
  const sheet = id==='preview' && o.print ? await sheets(files[0],o.print,o,+o.page) : null;
  const doc = await open(sheet?.blob || files[0]);
  try {
    if (id === 'fillable') {
      const pdf = await formDocument(files[0]);
      await createFields(pdf,doc,o.fields);
      return result('fillable.pdf',await pdf.save());
    }
    if (id === 'sign') return await sign(files[0],doc,o);
    if (id === 'annotate') return await annotate(files[0],doc,o.notes);
    const indices = sheet ? [0] : pages(o.page || o.pages, doc.numPages);
    if (['number','headers','watermark'].includes(id)) return await pageMarks(files[0],doc,id,indices,o);
    if (id === 'thumbnails') {
      if (!o.pages) self.postMessage({count:doc.numPages});
      for await (const i of tracked(indices.slice(0,o.limit || 250),'thumbnail')) {
        const page = await doc.getPage(i+1);
        const {width,height} = page.getViewport({scale:1});
        const canvas = await draw(page,256/Math.max(width,height),false);
        const thumb = await canvas.convertToBlob({type:'image/jpeg',quality:.84});
        canvas.width = 1;
        self.postMessage({thumb,index:i});
      }
      return {complete:true};
    }
    if (id === 'crop') return await crop(files[0], doc, indices, o);
    if (id === 'preview' || id === 'view') {
      check(indices.length === 1, 'Choose a single page.');
      const page = await doc.getPage(indices[0] + 1);
      const view = page.getViewport({scale:1});
      const {width, height} = view;
      const fields = o.form ? widgets(await formDocument(files[0]),indices[0],view) : undefined;
      // Only the viewer needs an export-resolution PNG. Scan controls reuse a
      // bounded page image while the original stays available for final export.
      const scale = id === 'view' ? +o.dpi / 72 :
        Math.min((o.compact?1280:1800) / Math.max(width,height),
          Math.sqrt((o.compact?800000:1600000) / (width*height)));
      const canvas = await draw(page, scale, false);
      try {
        const blob = await canvas.convertToBlob({type:'image/png'});
        check(blob.size <= 60000000, 'Output too large. Reduce resolution.');
        return {blob, width, height, fields, name:'page-' + (indices[0]+1) + '.png',
          count:sheet?.count ?? doc.numPages,slots:sheet?.slots,cols:sheet?.cols,rows:sheet?.rows};
      } finally { canvas.width=1; }
    }
    if (id === 'embedded') return await embedded(doc,indices);
    if (id === 'tiles') return await render(id,doc,indices,o);
    return await (['export','contact','compress','grayscale','redact','rasterize','straighten','adjust','invert','powerpoint','odp'].includes(id)
      ? render(id, doc, indices, o) : read(id, doc, files, indices, o));
  } finally { await doc.loadingTask.destroy(); }
});
