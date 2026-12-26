const test = require('node:test');
const assert = require('node:assert/strict');
const { evalBitmask, MAX_INPUT_BYTES } = require('./core.js');
test('evaluates 32-bit and 64-bit bitwise operations, shifts, and set bit positions', () => {
  const x = evalBitmask('0x0F0F ^ 0x00FF', 32);
  assert.equal(x.hex, '0x00000FF0');
  assert.equal(x.popcount, 8);
  assert.deepEqual(x.setBits, [4,5,6,7,8,9,10,11]);
  assert.equal(evalBitmask('0x80000000 >> 4', 32).hex, '0xF8000000');
  assert.equal(evalBitmask('0x80000000 >>> 4', 32).hex, '0x08000000');
  assert.equal(evalBitmask('1 << 40', 64).unsigned, '1099511627776');
  assert.equal(evalBitmask('~0', 32).unsigned, '4294967295');
});
test('rejects invalid shift counts, bad literals, and oversized input', () => {
  assert.throws(() => evalBitmask('1 << 32', 32), /between 0 and 31/);
  assert.throws(() => evalBitmask('0xZZ | 1', 32), /Invalid integer/);
  assert.throws(() => evalBitmask('1'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
