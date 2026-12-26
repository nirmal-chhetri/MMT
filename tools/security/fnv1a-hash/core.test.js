const test = require('node:test');
const assert = require('node:assert/strict');
const { computeFnv1a, MAX_INPUT_BYTES } = require('./core.js');
test('matches official FNV-1a 32-bit and 64-bit specification vectors', () => {
  assert.equal(computeFnv1a('').fnv1a32Hex, '811c9dc5');
  assert.equal(computeFnv1a('foobar').fnv1a32Hex, 'bf9cf968');
  assert.equal(computeFnv1a('foobar').fnv1a64Hex, '85944171f73967e8');
  assert.throws(() => computeFnv1a('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
