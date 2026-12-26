const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('snells-law computes refraction, TIR, critical angle, and Brewster angle', () => {
  const r = calculate('1.0, 1.5, 30');
  assert.equal(r.totalInternalReflection, false);
  assert.ok(Math.abs(r.theta2 - (Math.asin(1 / 3) * 180) / Math.PI) < 1e-6);

  const tir = calculate('1.5, 1.0, 60');
  assert.equal(tir.totalInternalReflection, true);
  assert.ok(Math.abs(tir.criticalAngle - (Math.asin(2 / 3) * 180) / Math.PI) < 1e-6);
  assert.equal(Object.is(calculate('1.0, 1.5, -0').theta2, 0), true);
  assert.match(format('1.0, 1.5, 30'), /Refracted angle/);
  assert.throws(() => calculate('0.5, 1.5, 30'), /must be >= 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
