const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('force-mass-accel solves F = ma across all three modes', () => {
  assert.equal(calculate('12, 3.5').force, 42);
  assert.equal(calculate('42, 12', 'Solve Accel (force N, mass kg)').accel, 3.5);
  assert.equal(calculate('42, 3.5', 'Solve Mass (force N, accel m/s²)').mass, 12);
  assert.equal(Object.is(calculate('10, -0').force, 0), true);
  assert.match(format('12, 3.5'), /Force \(F\)\s+: 42 N/);
  assert.throws(() => calculate('-2, 5'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
