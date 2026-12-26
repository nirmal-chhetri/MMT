const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToAscii, MAX_INPUT_BYTES } = require('./core.js');
test('decodes spaced, 0x, and \\x hex bytes to UTF-8 and strict ASCII', () => {
  assert.equal(hexToAscii('48 65 6c 6c 6f'), 'Hello');
  assert.equal(hexToAscii('0x4d, 0x4d, 0x54', 'Strict 7-bit ASCII'), 'MMT');
  assert.equal(hexToAscii('\\xc3\\xa9', 'UTF-8'), 'é');
});
test('rejects odd hex, non-ASCII in strict mode, invalid UTF-8, and oversized input', () => {
  assert.throws(() => hexToAscii('486'), /even number/);
  assert.throws(() => hexToAscii('c3 a9', 'Strict 7-bit ASCII'), /outside 7-bit ASCII/);
  assert.throws(() => hexToAscii('ff fe'), /valid UTF-8/);
  assert.throws(() => hexToAscii('41'.repeat(MAX_INPUT_BYTES)), /400,000 byte limit/);
});
