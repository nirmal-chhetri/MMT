import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const modules = path.resolve(process.argv[2] || 'scripts/pdf', 'node_modules');
const require = createRequire(import.meta.url);
const { build } = require(path.join(modules, 'esbuild'));
fs.mkdirSync('pdf', { recursive: true });

for (const engine of ['edit', 'render']) {
  const result = await build({
    entryPoints: ['scripts/pdf/' + engine + '.mjs'],
    nodePaths: [modules], bundle: true, platform: 'browser', target: 'es2022',
    format: 'iife', minify: true, write: false, legalComments: 'inline',
    // PDF.js runs both its API and parser in our one dedicated worker.
    define: engine === 'render' ? { window: 'globalThis' } : {}
  });
  // A file: URL cannot directly start a Worker in Chromium. Expose the
  // inert function only in that case, so the panel can build a local Blob.
  // Preserve the byte before the PDF cross-reference line ending without trailing source whitespace.
  const source = result.outputFiles[0].text.replace(/\x60 \n/g, '\x60\\x20\n');
  const code = '(function (run) {\n' +
    '  if (typeof document === "undefined") run();\n' +
    '  else window.MMT.pdfWorkers.' + engine + ' = run;\n' +
    '})(function () {\n' + source + '});\n';
  fs.writeFileSync('pdf/' + engine + '.worker.js', code);
}

let notices = '';
for (const name of ['pdf-lib', '@pdf-lib/standard-fonts', '@pdf-lib/upng', 'pako', 'tslib', 'fflate', 'pdfjs-dist']) {
  const dir = path.join(modules, name);
  const { version } = require(path.join(dir, 'package.json'));
  notices += name + ' ' + version + '\n\n';
  for (const file of fs.readdirSync(dir).filter(f => /license|notice/i.test(f))) {
    notices += fs.readFileSync(path.join(dir, file), 'utf8').trim() + '\n\n';
  }
}
fs.writeFileSync('pdf/LICENSES.txt', notices.replace(/[ \t]+\r?$/gm, '').replace(/\r/g, '').trimEnd() + '\n');
