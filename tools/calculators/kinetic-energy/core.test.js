const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('kinetic-energy solves KE, velocity, and mass accurately', () => {
  const r = calculate('10, 5');
  assert.equal(r.ke, 125);
  assert.equal(r.momentum, 50);

  const v = calculate('125, 10', 'Solve Velocity (KE J, mass kg)');
  assert.equal(v.velocity, 5);

  const m = calculate('125, 5', 'Solve Mass (KE J, velocity m/s)');
  assert.equal(m.mass, 10);
  assert.equal(Object.is(calculate('10, -0').ke, 0), true);
  assert.match(format('10, 5'), /Kinetic energy\s+: 125 J/);
  assert.throws(() => calculate('-1, 5'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
