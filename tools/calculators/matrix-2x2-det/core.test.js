const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('matrix-2x2-det computes determinant, trace, and inverse', () => {
  const r = calculate('4, 7, 2, 6');
  assert.equal(r.det, 10);
  assert.equal(r.trace, 10);
  assert.equal(r.invertible, true);
  assert.deepEqual(r.inverse, [[0.6, -0.7], [-0.2, 0.4]]);

  const sing = calculate('1, 2, 2, 4');
  assert.equal(Object.is(sing.det, 0), true);
  assert.equal(sing.invertible, false);
  assert.match(format('4, 7, 2, 6'), /Determinant\s+: 10/);
  assert.throws(() => calculate('1, 2, 3'), /Enter 4 numbers/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
