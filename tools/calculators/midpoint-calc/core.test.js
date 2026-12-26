const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('midpoint-calc computes 2D and 3D midpoints accurately', () => {
  const r2 = calculate('2, 4, 8, 10');
  assert.deepEqual(r2.midpoint, [5, 7]);

  const r3 = calculate('0, 0, 0, 2, 4, 6');
  assert.deepEqual(r3.midpoint, [1, 2, 3]);

  const z = calculate('-0, 0, 0, -0');
  assert.equal(Object.is(z.midpoint[0], 0), true);
  assert.match(format('2, 4, 8, 10'), /Midpoint \(50%\)\s+: \(5, 7\)/);
  assert.throws(() => calculate('1, 2, 3, 4, 5'), /exactly 4/);
  assert.throws(() => calculate('<b>sample</b>'), /4 coordinates/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
