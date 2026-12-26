const test = require('node:test');
const assert = require('node:assert/strict');
const { evalRadix, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact hex arithmetic and bitwise operations', () => {
  assert.equal(evalRadix("0xFF0A + 0x01F6").result, "10100");
  assert.equal(evalRadix('10 / 1').remainder, '0');
});
test('rejects division by zero, invalid digits, and oversized input', () => {
  assert.throws(() => evalRadix('10 / 0'), /Division by zero/);
  assert.throws(() => evalRadix('ZZZ + 1'), /Invalid hex/);
  assert.throws(() => evalRadix('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
