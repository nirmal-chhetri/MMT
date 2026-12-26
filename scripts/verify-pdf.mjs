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
const { unzipSync } = dep('fflate');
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
const image = { name: 'image.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64') };
const ids = fs.readdirSync('tools/pdf').map(name => name.slice(4));
let written;
const expected = { merge: 4, alternate: 4, delete: 2, extract: 1, organize: 3, repeat: 6,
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
    const fixture = ['merge','alternate','overlay','compare'].includes(id) ? [a,b] :
      ['fill','flatten','fields'].includes(id) ? form : id === 'images' ? image : a;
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
  if (values[id]) await tab.locator('[name=' + values[id][0] + ']').fill(values[id][1]);
  await tab.locator('.pdf-actions .primary').click();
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
  } else if (name.endsWith('.zip')) {
    const parts = Object.values(unzipSync(bytes));
    assert.equal(parts.length, 3);
    if (id === 'split') assert.equal((await PDFDocument.load(parts[0])).getPageCount(), 1);
  } else if (id === 'text' || id === 'find') assert.match(bytes.toString(), /Sample 2/);
  else if (id === 'view' || id === 'contact') {
    const hasInk = await tab.locator('.pdf-output img').evaluate(async img => {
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
    if (fileMode) assert.equal(await tab.locator('article:not([hidden])').count(), ids.length);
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
