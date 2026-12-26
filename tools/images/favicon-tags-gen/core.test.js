const test = require('node:test');
const assert = require('node:assert/strict');
const { buildFaviconTags, MAX_INPUT_BYTES } = require('./core.js');
test('builds clean modern favicon link tags and validates paths & hex colors', () => {
  const html = buildFaviconTags('basePath=/icons\nthemeColor=#1e293b');
  assert.match(html, /href="\/icons\/icon\.svg" type="image\/svg\+xml"/);
  assert.match(html, /content="#1e293b"/);
  assert.match(buildFaviconTags('', 'With PNG Fallbacks'), /sizes="512x512"/);
});
test('rejects unsafe paths, bad hex colors, and oversized input', () => {
  assert.throws(() => buildFaviconTags('basePath=javascript:alert(1)'), /root-relative path/);
  assert.throws(() => buildFaviconTags('themeColor=red'), /hex color/);
  assert.throws(() => buildFaviconTags('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
