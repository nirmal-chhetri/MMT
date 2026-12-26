const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dot-cross-product computes exact dot, cross, and orthogonal angle', () => {
  const r = calculate('1, 2, 3, 4, 5, 6');
  assert.equal(r.dot, 32);
  assert.deepEqual(r.cross, [-3, 6, -3]);

  const ortho = calculate('1, 0, 0, 0, 1, 0');
  assert.equal(Object.is(ortho.dot, 0), true);
  assert.deepEqual(ortho.cross, [0, 0, 1]);
  assert.ok(Math.abs(ortho.angleDeg - 90) < 1e-9);
  assert.match(format('1, 2, 3, 4, 5, 6'), /Dot product A·B\s+: 32/);
  assert.throws(() => calculate('1, 2, 3'), /4 values/);
  assert.throws(() => calculate('<b>sample</b>'), /4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
