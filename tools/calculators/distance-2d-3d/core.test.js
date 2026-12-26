const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('distance-2d-3d computes L2, L1, and L-infinity distances', () => {
  const d2 = calculate('0, 0, 3, 4');
  assert.equal(d2.euclidean, 5);
  assert.equal(d2.manhattan, 7);
  assert.equal(d2.chebyshev, 4);

  const d3 = calculate('1, 2, 3, 4, 6, 3');
  assert.equal(d3.dims, 3);
  assert.equal(d3.euclidean, 5);

  const z = calculate('-0, 0, 0, -0');
  assert.equal(Object.is(z.euclidean, 0), true);
  assert.match(format('1, 2, 3, 4, 6, 3'), /Euclidean \(L2\)\s+: 5/);
  assert.throws(() => calculate('1, 2, 3, 4, 5'), /4 coordinates|6 coordinates/);
  assert.throws(() => calculate('<b>sample</b>'), /4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
