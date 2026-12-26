const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToUtf8, MAX_INPUT_BYTES } = require('./core.js');
test('decodes multi-byte UTF-8 hex sequences accurately', () => {
  assert.equal(hexToUtf8('c3 a9 20 f0 9f 9a 80'), 'é 🚀');
});
test('rejects invalid UTF-8 and oversized input', () => {
  assert.throws(() => hexToUtf8('ff fe'), /valid UTF-8/);
  assert.throws(() => hexToUtf8('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
