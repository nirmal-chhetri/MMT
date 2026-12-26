const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTwos, MAX_INPUT_BYTES } = require('./core.js');
test("converts signed decimals and raw bits accurately across 8-64 bits", () => {
  const r = convertTwos('-42', '8-bit');
  assert.equal(r.hex, '0xD6');
  assert.equal(r.unsigned, '214');
  assert.equal(convertTwos('0xD6', '8-bit').signed, '-42');
  assert.equal(convertTwos('-1', '64-bit').hex, '0xFFFFFFFFFFFFFFFF');
});
test('rejects range overflow and oversized input', () => {
  assert.throws(() => convertTwos('128', '8-bit'), /between -128 and 127/);
  assert.throws(() => convertTwos('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
