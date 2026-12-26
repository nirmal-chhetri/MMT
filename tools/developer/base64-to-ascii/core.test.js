const test = require('node:test');
const assert = require('node:assert/strict');
const { base64ToAscii, MAX_INPUT_BYTES } = require('./core.js');
test('decodes Base64 to ASCII and UTF-8', () => {
  assert.equal(base64ToAscii('SGVsbG8sIE1NVCE=', 'Strict ASCII'), 'Hello, MMT!');
  assert.throws(() => base64ToAscii('w6k=', 'Strict ASCII'), /non-ASCII/);
});
test('rejects invalid Base64 and oversized input', () => {
  assert.throws(() => base64ToAscii('bad!'), /Invalid standard Base64/);
  assert.throws(() => base64ToAscii('A'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
