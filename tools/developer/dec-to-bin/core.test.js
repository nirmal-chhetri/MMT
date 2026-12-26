const test = require('node:test');
const assert = require('node:assert/strict');
const { convertRadix, MAX_INPUT_BYTES } = require('./core.js');
test('converts decimal to Binary with arbitrary BigInt precision', () => {
  assert.equal(convertRadix("255").value, "11111111");
  assert.equal(convertRadix('0').value, '0');
});
test('rejects invalid digits and oversized input', () => {
  assert.throws(() => convertRadix('ZZZ!'), /Invalid decimal/);
  assert.throws(() => convertRadix('0'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
