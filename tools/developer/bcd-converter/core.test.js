const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeBcd, decodeBcd, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes 8421 BCD nibbles accurately', () => {
  assert.equal(encodeBcd('2026'), '0010 0000 0010 0110');
  assert.equal(decodeBcd('0010 0000 0010 0110'), '2026');
  assert.equal(encodeBcd('09'), '0000 1001');
});
test('rejects invalid BCD nibbles (10-15) and oversized input', () => {
  assert.throws(() => decodeBcd('1010'), /Invalid 8421 BCD nibble/);
  assert.throws(() => decodeBcd('101'), /multiple of 4/);
  assert.throws(() => encodeBcd('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
