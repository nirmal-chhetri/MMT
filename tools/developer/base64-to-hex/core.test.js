const test = require('node:test');
const assert = require('node:assert/strict');
const { base64ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('converts raw binary Base64 and Base64URL payloads to hex', () => {
  assert.equal(base64ToHex('3q2+7w=='), 'deadbeef');
  assert.equal(base64ToHex('3q2-7w', 'UPPERCASE'), 'DEADBEEF');
  assert.equal(base64ToHex('3q2+7w==', 'Spaced'), 'de ad be ef');
});
test('rejects malformed Base64 and oversized input', () => {
  assert.throws(() => base64ToHex('!!!'), /Invalid Base64/);
  assert.throws(() => base64ToHex('a'), /Malformed Base64/);
  assert.throws(() => base64ToHex('A'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
