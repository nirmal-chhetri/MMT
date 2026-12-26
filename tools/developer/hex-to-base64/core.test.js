const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToBase64, MAX_INPUT_BYTES } = require('./core.js');
test('encodes raw hex bytes into standard Base64 and Base64URL', () => {
  assert.equal(hexToBase64('de ad be ef', 'Base64'), '3q2+7w==');
  assert.equal(hexToBase64('0xdeadbeef', 'Base64URL'), '3q2-7w');
});
test('rejects odd hex and oversized input', () => {
  assert.throws(() => hexToBase64('abc'), /even number/);
  assert.throws(() => hexToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
