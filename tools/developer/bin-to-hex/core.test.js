const test = require('node:test');
const assert = require('node:assert/strict');
const { convertRadix, MAX_INPUT_BYTES } = require('./core.js');
test('converts binary to Hex with arbitrary BigInt precision', () => {
  assert.equal(convertRadix("1101111010101101").value, "DEAD");
  assert.equal(convertRadix('0').value, '0');
});
test('rejects invalid digits and oversized input', () => {
  assert.throws(() => convertRadix('ZZZ!'), /Invalid binary/);
  assert.throws(() => convertRadix('0'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
