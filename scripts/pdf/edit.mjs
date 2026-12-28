import { PDFDocument, PDFPage, degrees, rgb, StandardFonts, PDFTextField, PDFCheckBox,
  PDFDropdown, PDFOptionList, PDFRadioGroup, PDFName } from 'pdf-lib';
import { archive, pages, report, result, check, serve } from './common.mjs';
import { compose, customize } from './layouts.mjs';
import { extractSource } from './import.mjs';

function paper(o, landscape = o.orientation === 'Landscape') {
  const size = { A4: [595.28, 841.89], Letter: [612, 792], Legal: [612, 1008], A5: [419.53, 595.28] }[o.paper];
  return landscape ? size.reverse() : size;
}

function fit(page, item, x, y, w, h, opacity = 1) {
  const scale = Math.min(w / item.width, h / item.height);
  const width = item.width * scale, height = item.height * scale;
  const box = { x: x + (w - width) / 2, y: y + (h - height) / 2, width, height, opacity };
  if (item.scaleToFit) page.drawImage(item, box);
  else page.drawPage(item, box);
}

async function create(id, files, o) {
  const doc = await PDFDocument.create();
  const [width, height] = paper(o);
  if (id === 'images') {
    for (const file of files) {
      let data = new Uint8Array(await file.arrayBuffer());
      if (String.fromCharCode(...data.slice(8,12)) === 'WEBP') {
        const image = await createImageBitmap(file);
        check(image.width*image.height<=16000000,'Use up to 16 megapixels.');
        const canvas = new OffscreenCanvas(image.width,image.height);
        canvas.getContext('2d').drawImage(image,0,0);
        image.close();
        data = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
      }
      const png = data[0] === 137 && data[1] === 80;
      check(png || (data[0] === 255 && data[1] === 216), 'Choose PNG or JPEG files.');
      if (png) {
        const header = new DataView(data.buffer);
        check(header.getUint32(16) * header.getUint32(20) <= 16000000, 'Use a PNG under 16 megapixels.');
      }
      const image = await (png ? doc.embedPng(data) : doc.embedJpg(data));
      const size = paper(o, image.width > image.height);
      fit(doc.addPage(size), image, 0, 0, ...size);
    }
  } else if (id === 'write') {
    check(o.body.trim(), 'Enter some text first.');
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const size = +o.size, line = size * 1.4;
    let page, y = 0;
    function print(text) {
      if (y < 40) {
        check(doc.getPageCount() < 250, 'Text exceeds 250 pages.');
        page = doc.addPage([width, height]);
        y = height - 40 - size;
      }
      if (text) page.drawText(text, { font, size, x: 40, y });
      y -= line;
    }
    for (const paragraph of o.body.replace(/\t/g, '    ').split(/\r?\n/)) {
      let row = '', used = 0;
      for (const word of paragraph.split(/(?<=\s)/)) {
        if (row && used + font.widthOfTextAtSize(word, size) > width - 80) {
          print(row); row = ''; used = 0;
        }
        for (const char of word) {
          const advance = font.widthOfTextAtSize(char, size);
          if (used + advance > width - 80) { print(row); row = ''; used = 0; }
          row += char; used += advance;
        }
      }
      print(row);
    }
  } else {
    const color = rgb(0.67, 0.73, 0.8);
    const line = (page, x, y, endX, endY) => page.drawLine({
      start: { x, y }, end: { x: endX, y: endY }, thickness: 0.45, color
    });
    for (let i = 0; i < +o.count; i++) {
      const page = doc.addPage([width, height]);
      if (o.pattern === 'Blank') continue;
      for (let y = 36; y < height - 35; y += 20) {
        if (o.pattern === 'Dotted') {
          for (let x = 36; x < width - 35; x += 20) line(page, x, y, x + 1.5, y);
        } else line(page, 36, y, width - 36, y);
      }
      if (o.pattern === 'Graph') {
        for (let x = 36; x < width - 35; x += 20) line(page, x, 36, x, height - 36);
      }
    }
  }
  return doc;
}

async function copyInto(out, doc, indices) {
  // Duplicate the page dictionary, sharing large resources such as scanned images.
  const seen = new Set();
  const unique = [...new Set(indices)];
  const copies = new Map((await out.copyPages(doc, unique)).map((page, i) => [unique[i], page]));
  for (const i of indices) {
    const page = copies.get(i);
    if (seen.has(i)) {
      const node = page.node.clone();
      out.addPage(PDFPage.of(node, out.context.register(node), out));
    } else out.addPage(page);
    seen.add(i);
  }
}

async function arrange(id, docs, o, all, selected) {
  const [doc, other] = docs;
  const out = await PDFDocument.create();
  if (id === 'merge') {
    for (const source of docs) await copyInto(out, source, source.getPageIndices());
    return out;
  }
  if (id === 'alternate') {
    const front = await out.copyPages(doc, all);
    const back = await out.copyPages(other, other.getPageIndices());
    if (o.backs === 'Reverse') back.reverse();
    for (let i = 0; i < Math.max(front.length, back.length); i++) {
      if (front[i]) out.addPage(front[i]);
      if (back[i]) out.addPage(back[i]);
    }
    return out;
  }
  let order = selected;
  if (id === 'delete') order = all.filter(i => !selected.includes(i));
  if (id === 'reverse') order = all.reverse();
  if (id === 'parity') order = all.filter(i => i % 2 === (o.side === 'Odd' ? 0 : 1));
  if (id === 'repeat') order = all.flatMap(i => Array(selected.includes(i) ? +o.copies + 1 : 1).fill(i));
  if (id === 'spread') order = all.flatMap(i => [i, i]);
  check(order.length && order.length <= 250, 'Keep between 1 and 250 output pages.');
  await copyInto(out, doc, order);
  if (id === 'spread') out.getPages().forEach((page, i) => {
    const { x, y, width, height } = page.getCropBox();
    check(!page.getRotation().angle, 'Use unrotated spreads.');
    const right = (i % 2 === 1) === (o.direction === 'Left first');
    page.setCropBox(x + (right ? width / 2 : 0), y, width / 2, height);
  });
  return out;
}

async function impose(id, doc, o) {
  const out = await PDFDocument.create();
  const order = doc.getPageIndices();
  const per = id === 'resize' ? 1 : id === 'booklet' ? 2 : +o.layout;
  const cols = Math.ceil(Math.sqrt(per)), rows = per / cols;
  const size = paper(o, per === 2 || o.orientation === 'Landscape');
  const w = size[0] / cols, h = size[1] / rows;
  if (id === 'booklet') {
    while (order.length % 4) order.push(null);
    const stack = order.splice(0);
    while (stack.length) order.push(stack.pop(), stack.shift(), stack.shift(), stack.pop());
  }
  let sheet;
  for (const [index, i] of order.entries()) {
    const pos = index % per;
    if (!pos) sheet = out.addPage(size);
    if (i === null) continue;
    const page = doc.getPage(i);
    check(!page.getRotation().angle, 'Use unrotated pages for print layouts.');
    if (!page.node.Contents()) continue;
    const { x, y, width, height } = page.getCropBox();
    const item = await out.embedPage(page, { left: x, bottom: y, right: x + width, top: y + height });
    fit(sheet, item, pos % cols * w, (rows - 1 - Math.floor(pos / cols)) * h, w, h);
  }
  return out;
}

function formData(doc, o) {
  const fields = doc.getForm().getFields();
  check(fields.length, 'No standard form fields found.');
  const values = Object.create(null);
  let input;
  if (o.json) {
    try { input = JSON.parse(o.json); } catch { throw new Error('Enter valid JSON, for example {"Name":"Sam"}.'); }
    check(input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).length, 'Enter a JSON object with field values.');
  }
  for (const field of fields) {
    const name = field.getName();
    const set = input && Object.hasOwn(input, name);
    const value = input?.[name];
    if (set) check(!field.isReadOnly(), 'Cannot change a read-only field.');
    if (field instanceof PDFCheckBox) {
      if (set) {
        check(typeof value === 'boolean', 'Checkboxes need true or false.');
        if (value) field.check(); else field.uncheck();
      }
      values[name] = field.isChecked();
    } else if (field instanceof PDFTextField) {
      if (set) {
        check(typeof value === 'string', 'Text fields need string values.');
        field.setText(value);
      }
      values[name] = field.getText() || '';
    } else if (field instanceof PDFDropdown || field instanceof PDFOptionList || field instanceof PDFRadioGroup) {
      if (set) {
        check(typeof value === 'string' || (Array.isArray(value) && value.every(item => typeof item === 'string')),
          'Use a string or a list of choices.');
        if (!value.length) field.clear();
        else field.select(value);
      }
      values[name] = field.getSelected() ?? '';
    }
  }
  if (input) check(Object.keys(input).every(k => Object.hasOwn(values, k)), 'Unknown field. Export form data to check names.');
  return JSON.stringify(values, null, 2);
}

async function edit(id, files, o) {
  if (['office','markup','from-eml','from-rtf'].includes(id)) return create('write',[],{...o,body:await extractSource(files[0],id)});
  if (id === 'scan') return create('images',files,o);
  if (['invoice','form','card'].includes(id)) return compose(id, o, paper(o));
  if (['write', 'images', 'create'].includes(id)) return create(id, files, o);
  const docs = [];
  let total = 0;
  for (const file of files) {
    const data = new Uint8Array(await file.arrayBuffer());
    check(new TextDecoder().decode(data.subarray(0, 1024)).includes('%PDF-'), 'Choose a valid PDF document.');
    const doc = await PDFDocument.load(data, { updateMetadata: false });
    total += doc.getPageCount();
    check(doc.getPageCount() && total <= 250, 'Use 1–250 pages in total.');
    docs.push(doc);
  }
  const [doc, other] = docs;
  const all = doc.getPageIndices();
  const selected = pages(o.pages, all.length);
  if (id === 'application') {
    const out = await create('write',[],o);
    check(out.getPageCount()+total<=250,'Use fewer than 250 pages including the letter.');
    for(const source of docs) await copyInto(out,source,source.getPageIndices());
    return out;
  }
  if (id === 'workflow') {
    const out = await PDFDocument.create();
    await copyInto(out,doc,selected);
    if(o.header?.trim()) await customize('headers',out,out.getPageIndices(),{...o,footer:''},paper);
    for(const page of out.getPages()) page.setRotation(degrees((page.getRotation().angle+parseInt(o.turn,10))%360));
    return out;
  }
  if (['repair','clean','viewer','bookmark','poster','sign','annotate','fillable','headers'].includes(id)) {
    return customize(id, doc, selected, o, paper);
  }
  if (id === 'split') {
    check(Number.isInteger(+o.every) && +o.every > 0, 'Choose a positive group size.');
    const zip = archive();
    for (let i = 0; i < all.length; i += +o.every) {
      const part = await PDFDocument.create();
      await copyInto(part, doc, all.slice(i, i + +o.every));
      zip.add('part-' + String(i / o.every + 1).padStart(3, '0') + '.pdf', await part.save());
    }
    return zip.finish('pages');
  }
  if (['merge','alternate','extract','delete','organize','reverse','parity','repeat','spread'].includes(id)) {
    return arrange(id, docs, o, all, selected);
  }
  if (['resize','booklet','nup'].includes(id)) return impose(id, doc, o);
  if (id === 'info') {
    const info = ['Pages: ' + all.length, 'Title: ' + (doc.getTitle() || '—'), 'Author: ' + (doc.getAuthor() || '—'),
      'Subject: ' + (doc.getSubject() || '—'), 'Keywords: ' + (doc.getKeywords() || '—'),
      'Creator: ' + (doc.getCreator() || '—'), 'Producer: ' + (doc.getProducer() || '—'),
      'Fields: ' + (doc.getForm().getFields().map(f => f.getName()).join(', ') || 'None'), ''];
    for (const [i, page] of doc.getPages().entries()) {
      const { width, height } = page.getCropBox();
      info.push('Page ' + (i + 1) + '  ·  ' + width.toFixed(1) + ' × ' + height.toFixed(1) + ' pt  ·  ' + page.getRotation().angle + '°');
    }
    return report('properties.txt', info.join('\n'));
  }
  if (id === 'metadata') {
    doc.setTitle(o.title); doc.setAuthor(o.author);
    doc.setSubject(o.subject); doc.setKeywords([o.keywords]);
  } else if (id === 'fields') return report('fields.json', formData(doc, o));
  else if (id === 'fill') formData(doc, o);
  else if (id === 'flatten') {
    check(doc.getForm().getFields().length, 'No standard form fields found.');
    doc.getForm().flatten();
  } else if (id === 'insert') {
    check(+o.page <= all.length && all.length + +o.copies <= 250, 'Check the page number and 250-page limit.');
    const { width, height } = doc.getPage(o.page - 1).getSize();
    for (let i = 0; i < +o.copies; i++) doc.insertPage(o.page - (o.position === 'Before' ? 1 : 0), [width, height]);
  } else {
    let overlay, font;
    if (id === 'overlay') {
      check(other.getPageCount() === 1 && other.getPage(0).node.Contents() && !other.getPage(0).getRotation().angle,
        'Use one nonblank, unrotated page as the second file.');
      overlay = await doc.embedPage(other.getPage(0));
    }
    for (const [index, i] of [...new Set(selected)].entries()) {
      const page = doc.getPage(i);
      const { x, y, width, height } = page.getCropBox();
      if (id === 'rotate') {
        page.setRotation(degrees((page.getRotation().angle + Number.parseInt(o.angle, 10) + 360) % 360));
      } else if (id === 'uncrop') page.node.set(PDFName.of('CropBox'), page.node.MediaBox());
      else if (id === 'crop') {
        const w = width - o.left - o.right, h = height - o.top - o.bottom;
        check(w > 0 && h > 0, 'Margins must leave some page visible.');
        page.setCropBox(x + +o.left, y + +o.bottom, w, h);
      } else if (id === 'overlay') fit(page, overlay, x, y, width, height, o.opacity / 100);
      else {
        const mark = id === 'watermark';
        font ||= await page.doc.embedFont(StandardFonts.Helvetica);
        const label = o.label || (o.prefix || '') + String(+o.start + index).padStart(+o.digits || 1, '0');
        const size = Math.min(+o.size || (mark ? 64 : 12), width * 0.85 / font.widthOfTextAtSize(label, 1));
        const length = font.widthOfTextAtSize(label, size);
        const offset = o.place === 'Top' ? height - 24 - size : o.place === 'Bottom' ? 20 : (height - size) / 2;
        page.drawText(label, { font, size, x: x + width / 2 - length * (mark ? 0.43 : 0.5),
          y: y + offset - (mark ? length / 4 : 0), rotate: degrees(mark ? 30 : 0), opacity: mark ? o.opacity / 100 : 1 });
      }
    }
  }
  return doc;
}

serve(async (id, files, o) => {
  const out = await edit(id, files, o);
  return out instanceof PDFDocument ? result(id + '.pdf', await out.save()) : out;
});
