const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupMime, formatMimeLookup, MAX_INPUT_BYTES } = require('./core.js');

test('resolves extensions, filenames, MIME types, wildcards, and keywords bidirectionally', () => {
  assert.equal(lookupMime('json')[0].mime, 'application/json');
  assert.equal(lookupMime('.svg')[0].mime, 'image/svg+xml');
  assert.equal(lookupMime('bundle.min.js')[0].mime, 'text/javascript');
  assert.deepEqual(lookupMime('font/woff2')[0].extensions, ['woff2']);

  const imgs = lookupMime('image/*');
  assert.ok(imgs.length >= 8 && imgs.every(e => e.mime.startsWith('image/')));

  const fonts = lookupMime('font');
  assert.ok(fonts.some(e => e.mime === 'font/woff2'));
  assert.equal(JSON.parse(formatMimeLookup('.wasm', 'JSON'))[0].mime, 'application/wasm');
});

test('rejects unknown queries and enforces 1,024 byte cap', () => {
  assert.throws(() => lookupMime('.notarealext999'), /No MIME type/);
  assert.throws(() => lookupMime('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
