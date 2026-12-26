const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc64, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical RevEng check values for CRC-64/ECMA-182 and CRC-64/XZ on "123456789"', () => {
  const r = computeCrc64('123456789');
  assert.equal(r.ecma182Hex, '6c40df5f0b497347');
  assert.equal(r.xzHex, '995dc9bbdf1939fa');
  assert.equal(computeCrc64('').ecma182Hex, '0000000000000000');
  assert.equal(computeCrc64('').xzHex, '0000000000000000');
});
test('rejects oversized input', () => {
  assert.throws(() => computeCrc64('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});
