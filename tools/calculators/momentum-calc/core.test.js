const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('momentum-calc solves momentum, velocity, and impulse', () => {
  const r = calculate('5, 12');
  assert.equal(r.momentum, 60);
  assert.equal(r.ke, 360);

  assert.equal(calculate('60, 5', 'Velocity (momentum, mass kg)').velocity, 12);
  assert.equal(calculate('150, 0.4', 'Impulse (force N, duration s)').impulse, 60);
  assert.equal(Object.is(calculate('5, -0').momentum, 0), true);
  assert.match(format('5, 12'), /Momentum \(p\)\s+: 60/);
  assert.throws(() => calculate('-5, 10'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
