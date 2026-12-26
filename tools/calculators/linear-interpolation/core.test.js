const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('linear-interpolation computes 2-point interpolation, lerp, and inverse lerp', () => {
  const r = calculate('0, 32, 100, 212, 25');
  assert.equal(r.y, 77);
  assert.equal(r.t, 0.25);
  assert.equal(r.extrapolated, false);

  const l = calculate('10, 20, 0.5', 'Lerp (a, b, t)');
  assert.equal(l.result, 15);

  const inv = calculate('10, 20, 15', 'Inverse Lerp (a, b, value)');
  assert.equal(inv.t, 0.5);
  assert.equal(Object.is(calculate('0, 0, 10, 10, -0').y, 0), true);
  assert.match(format('0, 32, 100, 212, 25'), /Interpolated y\s+: 77/);
  assert.throws(() => calculate('5, 0, 5, 10, 5'), /must be distinct/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 5 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
