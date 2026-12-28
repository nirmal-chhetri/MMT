import { PDFDocument, PDFName, PDFHexString, StandardFonts, rgb } from 'pdf-lib';
import { check } from './common.mjs';

function put(page, font, text, x, y, size, room) {
  if (!text) return;
  check(font.widthOfTextAtSize(text, size) <= room, 'Text is too long for this area. Shorten the label or reduce the size.');
  page.drawText(text, { x, y, size, font });
}

export async function compose(id, o, [w, h]) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([w, h]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const line = (text, y, size = 13, x = 40, room = w - x - 40) => put(page, font, text, x, y, size, room);
  if (id === 'card') {
    page.drawRectangle({ x: 26, y: 26, width: w - 52, height: h - 52, borderWidth: 3, borderColor: rgb(.16,.34,.76) });
    for (const [value, y, size] of [[o.title,h*.65,26],[o.message,h*.5,17],[o.signer,h*.35,13]]) {
      line(value, y, size, (w - font.widthOfTextAtSize(value, size)) / 2, w - 80);
    }
    return doc;
  }
  put(page, bold, o.title || (id === 'form' ? 'Form' : 'Invoice'), 40, h - 60, 21, w - 80);
  const rows = (id === 'form' ? o.labels : o.items).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  check(rows.length && rows.length <= 20, 'Use 1 to 20 lines.');
  if (id === 'form') {
    const form = doc.getForm();
    rows.forEach((row, i) => {
      const box = row.startsWith('[]');
      const label = box ? row.slice(2).trim() : row;
      check(label && !label.includes('.') && !form.getFieldMaybe(label), 'Use different field names without periods.');
      const y = h - 106 - i * ((h - 140) / 19);
      line(label, y, 11, 40, w * .4 - 42);
      const field = box ? form.createCheckBox(label) : form.createTextField(label);
      field.addToPage(page, { x: w * .4, y: y - 4, width: box ? 15 : w * .6 - 40, height: 16 });
    });
    return doc;
  }
  line('From  ' + o.seller, h - 96);
  line('Bill to  ' + o.buyer, h - 119);
  const columns = [40, w*.49, w*.59, w*.77, w-26];
  let total = 0;
  const row = (cells, y) => cells.forEach((value, j) => line(value, y, 10, columns[j], columns[j+1] - columns[j] - 6));
  row(['Item','Qty','Unit price','Amount'], h - 160);
  rows.forEach((s, i) => {
    const [name, count, price, ...extra] = s.split(',').map(v => v.trim());
    check(!extra.length && name && /^[1-9]\d{0,4}$/.test(count) && /^\d{1,7}(?:\.\d{1,2})?$/.test(price), 'Use description, whole quantity, price on line ' + (i + 1));
    const cents = Math.round(+price * 100) * +count;
    total += cents;
    row([name,count,(+price).toFixed(2),(cents / 100).toFixed(2)], h - 183 - i * ((h - 274) / 19));
  });
  put(page, bold, 'Total  ' + o.currency + ' ' + (total / 100).toFixed(2), 40, 48, 16, w - 80);
  return doc;
}

export async function customize(id, doc, selected, o, paper) {
  const ctx = doc.context;
  const name = PDFName.of;
  if (id === 'repair') return doc;
  if (id === 'clean') {
    const info = ctx.trailerInfo.Info;
    if (info) ctx.delete(info);
    delete ctx.trailerInfo.Info;
    const xmp = doc.catalog.get(name('Metadata'));
    if (xmp) ctx.delete(xmp);
    doc.catalog.delete(name('Metadata'));
  } else if (id === 'viewer') {
    doc.catalog.set(name('PageLayout'), name(o.view));
    doc.catalog.set(name('PageMode'), name(o.nav));
  } else if (id === 'bookmark') {
    const rows = o.bookmarks.trim().split(/\r?\n/);
    check(rows.length <= 250, 'Use up to 250 bookmarks.');
    const parent = ctx.nextRef(), refs = rows.map(() => ctx.nextRef());
    rows.forEach((s, i) => {
      const m = /^(\d+)\s+(.{1,160})$/.exec(s.trim());
      check(m && +m[1] > 0 && +m[1] <= doc.getPageCount(), 'Check the page and title on line ' + (i+1));
      ctx.assign(refs[i], ctx.obj({ Title: PDFHexString.fromText(m[2]), Parent: parent,
        Dest: [doc.getPage(+m[1]-1).ref,'Fit'], Prev: refs[i-1], Next: refs[i+1] }));
    });
    ctx.assign(parent, ctx.obj({ Type:'Outlines', Count:rows.length, First:refs[0], Last:refs.at(-1) }));
    doc.catalog.set(name('Outlines'), parent);
  } else if (id === 'poster') {
    const out = await PDFDocument.create();
    const [w, h] = paper(o);
    check(selected.length * o.across * o.down <= 250, 'Limit the poster to 250 sheets.');
    for (const i of selected) {
      const p = doc.getPage(i);
      check(!p.getRotation().angle && p.node.Contents(), 'Select unrotated pages with content.');
      const image = await out.embedPage(p);
      const scale = Math.min(w * o.across / image.width, h * o.down / image.height);
      for (let y = o.down - 1; y >= 0; y--) for (let x = 0; x < o.across; x++) {
        out.addPage([w,h]).drawPage(image, { x: -x*w, y: -y*h, xScale:scale, yScale:scale });
      }
    }
    return out;
  } else {
    const font = await doc.embedFont(id === 'sign' ? StandardFonts.TimesRomanItalic : StandardFonts.Helvetica);
    if (id === 'headers') check(o.header.trim() || o.footer.trim(), 'Enter a header or footer.');
    for (const i of new Set(id === 'headers' ? selected : [+o.page - 1])) {
      check(i >= 0 && i < doc.getPageCount(), 'Check the page number.');
      const page = doc.getPage(i);
      check(!page.getRotation().angle, 'Use an unrotated page.');
      const box = page.getCropBox();
      const { width, height } = box;
      if (id === 'headers') {
        check(height > 2 * o.size + 40, 'Use a smaller font size.');
        put(page, font, o.header, box.x + 20, box.y + height - 16 - o.size, +o.size, width - 40);
        put(page, font, o.footer, box.x + 20, box.y + 16, +o.size, width - 40);
        continue;
      }
      const x = box.x + +o.left, y = box.y + height - o.top;
      const h = +(o.boxheight || o.size || 20), w = +(o.boxwidth || 20);
      check(+o.left+w < width && +o.top+h*1.2 < height, 'Choose a position inside the page.');
      if (id === 'sign') put(page, font, o.signer, x, y-h, h, width-o.left);
      if (id === 'fillable') {
        const form = doc.getForm();
        check(!form.getFieldMaybe(o.fieldname), 'This field name already exists.');
        const field = o.kind === 'Text' ? form.createTextField(o.fieldname) : form.createCheckBox(o.fieldname);
        field.addToPage(page, {x, y:y-h, width:w, height:h});
      }
      if (id === 'annotate') page.node.addAnnot(ctx.register(ctx.obj({
        Type:'Annot', Subtype:'Text', Rect:[x,y-h,x+w,y], Contents:PDFHexString.fromText(o.label), Name:'Comment'
      })));
    }
  }
  return doc;
}
