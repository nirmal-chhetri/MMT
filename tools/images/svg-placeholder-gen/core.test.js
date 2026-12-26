const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPlaceholder, MAX_INPUT_BYTES } = require('./core.js');
test('generates escaped SVG placeholder markup and data URIs', () => {
  assert.match(buildPlaceholder('640x360, #eee, #333, <Demo>'), /&lt;Demo&gt;/);
  assert.match(buildPlaceholder('320x200', 'Data URI'), /^data:image\/svg\+xml;charset=utf-8,/);
  assert.throws(() => buildPlaceholder('10x10'), /16–8,000/);
  assert.throws(() => buildPlaceholder('640x360, #eee, #333, ' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});
