const test = require('node:test');
const assert = require('node:assert/strict');
const { asciiToBase64, MAX_INPUT_BYTES } = require('./core.js');
test('encodes ASCII/UTF-8 to Base64 and MIME wrapped lines', () => {
  assert.equal(asciiToBase64('Hello, MMT!'), 'SGVsbG8sIE1NVCE=');
  assert.match(asciiToBase64('A'.repeat(80), 'MIME (76-char lines)'), /\n/);
});
test('rejects oversized input', () => {
  assert.throws(() => asciiToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
