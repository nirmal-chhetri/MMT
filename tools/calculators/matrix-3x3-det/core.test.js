const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('matrix-3x3-det computes exact determinant and inverse', () => {
  const r = calculate('1, 2, 3\n0, 1, 4\n5, 6, 0');
  assert.equal(r.det, 1);
  assert.equal(r.trace, 2);
  assert.deepEqual(r.inverse, [[-24, 18, 5], [20, -15, -4], [-5, 4, 1]]);

  const sing = calculate('1, 2, 3, 4, 5, 6, 7, 8, 9');
  assert.equal(Object.is(sing.det, 0), true);
  assert.equal(sing.invertible, false);
  assert.match(format('1, 2, 3\n0, 1, 4\n5, 6, 0'), /Determinant\s+: 1/);
  assert.throws(() => calculate('1, 2, 3'), /Enter 9 numbers/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 9 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
