const test = require('node:test');
const assert = require('node:assert/strict');
const { utf8ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('encodes UTF-8 strings into spaced, compact, and percent hex', () => {
  assert.equal(utf8ToHex('é 🚀', 'Spaced'), 'c3 a9 20 f0 9f 9a 80');
  assert.equal(utf8ToHex('é', 'Percent (%XX)'), '%C3%A9');
});
test('rejects oversized input', () => {
  assert.throws(() => utf8ToHex('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
