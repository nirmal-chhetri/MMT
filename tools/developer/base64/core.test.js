const test = require('node:test');
const assert = require('node:assert/strict');
const { transformBase64, maxInputBytes, panelConfig } = require('./core.js');

test('base64: round-trips UTF-8 text including BOM and emoji', () => {
  const sample = '\uFEFF + / ? é 東京 🎨';
  const encoded = transformBase64(sample, 'Encode');
  assert.equal(transformBase64(encoded, 'Decode'), sample);
  assert.equal(panelConfig.run(panelConfig.sample, 'Encode'), 'SGVsbG8sIHdvcmxkIQ==');
});

test('base64: rejects invalid Base64, invalid UTF-8, and oversized input', () => {
  assert.throws(() => transformBase64('%xx', 'Decode'), /valid Base64/);
  assert.throws(() => transformBase64('/+8=', 'Decode'), /valid Base64/);
  assert.throws(() => transformBase64('a'.repeat(maxInputBytes + 1), 'Encode'), /400,000 bytes/);
});
