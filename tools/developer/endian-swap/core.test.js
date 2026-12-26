const test = require('node:test');
const assert = require('node:assert/strict');
const { swapEndian, MAX_INPUT_BYTES } = require('./core.js');
test('swaps 16-bit, 32-bit, and 64-bit hex values accurately with exact BigInt values', () => {
  const r32 = swapEndian('0x12345678');
  assert.equal(r32.swappedHex, '0x78563412');
  assert.equal(r32.originalUnsigned, '305419896');
  const r16 = swapEndian('0xFF00', '16-bit');
  assert.equal(r16.swappedHex, '0x00FF');
  assert.equal(r16.originalSigned, '-256');
  assert.equal(r16.swappedUnsigned, '255');
  const r64 = swapEndian('0x0102030405060708');
  assert.equal(r64.swappedHex, '0x0807060504030201');
});
test('rejects invalid byte widths and oversized input', () => {
  assert.throws(() => swapEndian('0x123456'), /requires 2 .*4 .*or 8/);
  assert.throws(() => swapEndian('0x123456', '16-bit'), /exceeding 16-bit/);
  assert.throws(() => swapEndian('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
