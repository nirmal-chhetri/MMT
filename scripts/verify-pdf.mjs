import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { startDistServer } from './lib/static-server.mjs';

const require = createRequire(import.meta.url);
const dep = name => require(path.resolve(process.argv[2] || 'scripts/pdf', 'node_modules', name));
const { chromium } = dep('playwright-core');
const { PDFDocument, PDFName, PDFString } = dep('pdf-lib');
const { unzipSync, zipSync } = dep('fflate');
const browser = await chromium.launch({ channel: process.env.PDF_BROWSER || 'msedge', headless: true });
const { server, baseUrl } = await startDistServer({ distDir: path.resolve('dist'), host: '127.0.0.1', port: 0 });
const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
const tab = await context.newPage();
tab.setDefaultTimeout(7000);
tab.on('pageerror', error => console.error(error.message));
tab.on('console', msg => { if (msg.type() === 'error') console.error(msg.text().slice(0,300)); });
const requests = [];
tab.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
async function sample(count, form = false) {
  const doc = await PDFDocument.create();
  for (let i = 1; i <= count; i++) {
    const page = doc.addPage([300 + i, 400]);
    page.drawText('Sample ' + i, { x: 30, y: 230 });
    if (form) doc.getForm().createTextField('Name').addToPage(page, { x: 20, y: 20, width: 150, height: 30 });
  }
  if (count === 3) {
    doc.setAuthor('Synthetic author');
    const image = await doc.embedPng(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'));
    doc.getPage(0).drawImage(image, {x:10,y:10,width:10,height:10});
    const pdf = doc.context;
    const page = doc.getPage(0);
    const link = pdf.register(pdf.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [10,10,60,25],
      A: { S: 'URI', URI: PDFString.of('https://example.invalid/test') }
    }));
    const note = pdf.register(pdf.obj({
      Type: 'Annot', Subtype: 'Text', Rect: [70,10,90,30],
      T: PDFString.of('Alex'), Contents: PDFString.of('Check <b>markup</b>')
    }));
    page.node.set(PDFName.of('Annots'), pdf.obj([link, note]));
    const outline = pdf.nextRef();
    const item = pdf.register(pdf.obj({
      Title: PDFString.of('Start here'), Parent: outline, Dest: [page.ref, 'Fit']
    }));
    pdf.assign(outline, pdf.obj({ Type: 'Outlines', First: item, Last: item, Count: 1 }));
    doc.catalog.set(PDFName.of('Outlines'), outline);
  }
  return { name: 'synthetic.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
}
const a = await sample(3), b = await sample(1), form = await sample(1, true);
const image = { name: 'image.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') };
const ids = fs.readdirSync('tools/pdf').map(name => name.slice(4));
let written;
const expected = { 'from-eml':1, 'from-rtf':1, office:1, markup:1, scan:1, application:4, invoice:1, form:1, card:1, poster:12, merge: 4, alternate: 4, delete: 2, extract: 1, organize: 3, repeat: 6,
  spread: 6, insert: 4, parity: 2, nup: 2, booklet: 2, write: 1, create: 1, images: 1, fill: 1, flatten: 1 };

async function run(id, fileMode) {
  await context.setOffline(fileMode);
  const url = fileMode ? pathToFileURL(path.resolve('index.html')).href + '#/pdf-' + id
    : baseUrl + '/tools/pdf-' + id + '/';
  await tab.goto(url);
  const status = tab.locator('.pdf-status');
  await tab.waitForFunction(() => /Ready|unavailable|Unable/.test(document.querySelector('.pdf-status')?.textContent));
  assert.equal(await status.textContent(), 'Ready offline');
  await context.setOffline(true);
  requests.length = 0;
  const picker = tab.locator('.pdf-tool input[type=file]');
  if (await picker.count()) {
    const fixture = id === 'from-rtf' ? {name:'basic.rtf',mimeType:'application/rtf',buffer:Buffer.from('{\\rtf1 Hello there}')} :
      id === 'from-eml' ? {name:'mail.eml',mimeType:'message/rfc822',buffer:Buffer.from('Subject: Hello\r\n\r\nTest message')} :
      id === 'office' ? {name:'example.docx',mimeType:'application/zip',buffer:Buffer.from(zipSync({'word/document.xml':Buffer.from('<w:document><w:p><w:t>Hello</w:t></w:p></w:document>')}))} :
      id === 'markup' ? {name:'page.html',mimeType:'text/html',buffer:Buffer.from('<p>Sample</p>')} :
      ['merge','alternate','overlay','compare'].includes(id) ? [a,b] :
      ['fill','flatten','fields'].includes(id) ? form : ['images','scan'].includes(id) ? image : a;
    await picker.setInputFiles(fixture);
  }
  if (id === 'extract') {
    await picker.setInputFiles({ ...a, buffer: Buffer.from('invalid') });
    await tab.locator('[name=pages]').fill('1');
    await tab.locator('.pdf-actions .primary').click();
    await tab.waitForFunction(() => document.querySelector('.pdf-status').textContent.includes('valid PDF'));
    await picker.setInputFiles(a);
  }
  const values = { delete: ['pages','2'], extract: ['pages','2'], organize: ['pages','3,1,3'],
    write: ['body','Hello world'], fill: ['json','{"Name":"Sam"}'], stamp: ['label','Test'],
    watermark: ['label','Draft'], find: ['query','Sample'], metadata: ['author','Alex'] };
  if (id === 'delete') {
    const range = tab.locator('[name=pages]');
    for (const invalid of ['0', '4', '1-3', '-1']) {
      await range.fill(invalid);
      await tab.locator('.pdf-actions .primary').click();
      await tab.waitForFunction(() => /Choose pages|Keep between|Enter page/.test(document.querySelector('.pdf-status').textContent));
      assert.equal(await tab.locator('.pdf-output a').count(), 0);
    }
  }
  if (id === 'fill') await tab.locator('.pdf-live summary').click();
  if (id === 'fillable') await tab.getByRole('button',{name:'Add text',exact:true}).click();
  if (values[id]) await tab.locator('[name=' + values[id][0] + ']').fill(values[id][1]);
  const options = {
    redact:{regions:'1,0,0,100,100'}, sign:{signer:'Alex'}, headers:{header:'Heading'},
    bookmark:{bookmarks:'1 Start\n3 End'}, form:{labels:'Full name\n[] Approved'}, fillable:{fieldname:'Name'},
    invoice:{buyer:'Client',seller:'Shop',items:'Paper, 2, 12.50'}, card:{title:'Hi',message:'Welcome',signer:'Sam'},
    annotate:{label:'Review'},application:{body:'Application letter'}
  };
  for (const [field,value] of Object.entries(options[id] || {})) await tab.locator('[name=' + field + ']').fill(value);
  if (id === 'view') await tab.locator('.pdf-output a').waitFor();
  else await tab.locator('.pdf-actions .primary').click();
  await tab.waitForFunction(() => {
    const msg = document.querySelector('.pdf-status')?.textContent;
    return msg && !/Processing|Ready offline/.test(msg);
  });
  const statusText = await status.textContent();
  assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'horizontal overflow');
  assert.match(statusText, /^Ready ·/);
  const link = tab.locator('.pdf-output a');
  const [download] = await Promise.all([tab.waitForEvent('download'), link.click()]);
  const bytes = fs.readFileSync(await download.path());
  if (id === 'write') written = { ...a, buffer: bytes };
  const name = download.suggestedFilename();
  if (name.endsWith('.pdf')) {
    const doc = await PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(), expected[id] ?? 3);
    const first = doc.getPage(0);
    if (id === 'rotate') assert.equal(first.getRotation().angle, 90);
    if (id === 'crop') assert.equal(first.getCropBox().width, 265);
    if (id === 'organize') assert.deepEqual(doc.getPages().map(p => p.getWidth()), [303,301,303]);
    if (id === 'metadata') assert.equal(doc.getAuthor(), 'Alex');
    if (id === 'fill') assert.equal(doc.getForm().getTextField('Name').getText(), 'Sam');
    if (id === 'flatten') assert.equal(doc.getForm().getFields().length, 0);
    if (id === 'form' || id === 'fillable') assert.equal(doc.getForm().getFields().length, id === 'form' ? 2 : 1);
    if (id === 'bookmark') assert.equal(doc.catalog.lookup(PDFName.of('Outlines')).get(PDFName.of('Count')).asNumber(), 2);
    if (id === 'clean') assert.equal(doc.getAuthor(), undefined);
    if (id === 'redact') assert.equal(first.node.Annots()?.size() || 0,0);
  } else if (/\.(xlsx|docx|pptx|odt|odp|ods|epub)$/.test(name)) {
    const entries = unzipSync(bytes);
    const xml = Object.entries(entries).filter(([k]) => /\.(xml|xhtml)$/.test(k)).map(([,v])=>Buffer.from(v).toString());
    assert.ok(xml.length);
    assert.ok(await tab.evaluate(parts => parts.every(x => !new DOMParser().parseFromString(x,'application/xml').querySelector('parsererror')),xml));
    if (['powerpoint','odp'].includes(id)) assert.equal(Object.keys(entries).filter(k=>k.endsWith('.jpg')).length,3);
    else assert.match(xml.join(''),/Sample 2/);
  } else if (['markdown','rtf','html'].includes(id)) {
    assert.match(bytes.toString(),/Sample 2/);
  } else if (name.endsWith('.zip')) {
    const parts = Object.values(unzipSync(bytes));
    assert.equal(parts.length, id==='embedded'?1:3);
    if (id === 'split') assert.equal((await PDFDocument.load(parts[0])).getPageCount(), 1);
  } else if (id === 'text' || id === 'find' || id === 'summary') assert.match(bytes.toString(), /Sample 2/);
  else if (id === 'view' || id === 'contact') {
    const hasInk = await tab.locator(id === 'view' ? '.scan-paper img' : '.pdf-output img').evaluate(async img => {
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data.some(channel => channel < 100);
    });
    assert.ok(hasInk, 'Rendered page should contain visible ink');
  }
  else if (id === 'links') assert.match(bytes.toString(), /example\.invalid\/test/);
  else if (id === 'comments') assert.match(bytes.toString(), /Check <b>markup<\/b>/);
  else if (id === 'outline') assert.match(bytes.toString(), /Start here/);
  else if (id === 'fields') assert.equal(JSON.parse(bytes).Name, '');
  else if (id === 'runs') assert.equal(JSON.parse(bytes)[0].text, 'Sample 1');
  await tab.locator('.pdf-actions .link').first().click();
  assert.equal(await link.count(), 0);
  assert.deepEqual(requests, []);
}

try {
  const targets = process.argv.slice(3);
  for (const fileMode of [false,true]) {
    written = null;
    await context.setOffline(fileMode);
    await tab.goto(fileMode ? pathToFileURL(path.resolve('index.html')).href : baseUrl);
    await tab.locator('#filters').selectOption('PDF');
    await tab.waitForSelector('article:not([hidden]) a[href*="pdf-merge"]');
    if (fileMode) await tab.waitForFunction(n => document.querySelectorAll('article:not([hidden])').length === n, ids.length);
    for (const id of targets.length ? targets : ids) {
      try { await run(id, fileMode); }
      catch (error) {
        process.exitCode = 1;
        console.error(fileMode ? 'file' : 'http', id, error.message.slice(0,350));
        await tab.goto('about:blank');
      }
    }
    if (written) {
      // Cross-check the generator's output in the separate PDF.js reader.
      await run('text', fileMode);
      await tab.locator('.pdf-tool input[type=file]').setInputFiles(written);
      await tab.locator('.pdf-actions .primary').click();
      await tab.waitForFunction(() => document.querySelector('.pdf-output textarea')?.value === 'Hello world');
      assert.deepEqual(requests, []);
    }
    console.log(fileMode ? 'Disk' : 'HTTP', 'finished', targets.length || ids.length, 'PDF cases');
  }
} finally { await browser.close(); server.close(); }
