const test = require('node:test');
const assert = require('node:assert/strict');
const { transformUrl, maxInputBytes, panelConfig } = require('./core.js');

test('url: round-trips UTF-8 and special URL characters', () => {
  const sample = '\uFEFF + / ? é 東京 🎨';
  const encoded = transformUrl(sample, 'Encode');
  assert.equal(transformUrl(encoded, 'Decode'), sample);
  assert.equal(panelConfig.run(panelConfig.sample, 'Encode'), 'Tea%20%26%20coffee');
});

test('url: rejects malformed percent sequences and oversized input', () => {
  assert.throws(() => transformUrl('%xx', 'Decode'), /percent-encoded/);
  assert.throws(() => transformUrl('%E0%A4%A', 'Decode'), /percent-encoded/);
  assert.throws(() => transformUrl('a'.repeat(maxInputBytes + 1), 'Encode'), /400,000 bytes/);
});
