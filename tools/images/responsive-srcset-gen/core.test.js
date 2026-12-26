const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSrcset, MAX_INPUT_BYTES } = require('./core.js');
test('generates CLS-safe width/height srcset and AVIF/WebP picture tags with escaped alt', () => {
  const img = buildSrcset('base=/img/card\nwidths=400, 800\nratio=16:9\nalt=A "quoted" <pic>');
  assert.match(img, /width="800" height="450"/);
  assert.match(img, /alt="A &quot;quoted&quot; &lt;pic&gt;"/);
  const pic = buildSrcset('base=/img/card\nwidths=400, 800', '<picture> AVIF + WebP');
  assert.match(pic, /type="image\/avif"/);
  assert.match(pic, /type="image\/webp"/);
});
test('rejects invalid paths, out-of-range widths, and oversized input', () => {
  assert.throws(() => buildSrcset('base=javascript:x'), /clean https:\/\/ or root-relative/);
  assert.throws(() => buildSrcset('widths=99999'), /16 and 16,384/);
  assert.throws(() => buildSrcset('alt=' + 'a'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});
