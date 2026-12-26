const test = require('node:test');
const assert = require('node:assert/strict');
const { toGray, fromGray, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes reflected binary Gray code with 1-bit adjacency', () => {
  assert.equal(toGray('13').grayBinary, '1011');
  assert.equal(fromGray('1011').decimal, '13');
  assert.equal(toGray('0b0101').grayBinary, '0111');
  assert.equal(fromGray('0111').binary, '0101');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => toGray('-1'), /non-negative/);
  assert.throws(() => fromGray('1021'), /Gray code binary/);
  assert.throws(() => toGray('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
