const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('sphere-volume computes volume and surface area accurately', () => {
  const r = calculate('3');
  assert.ok(Math.abs(r.volume - 36 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.surfaceArea - 36 * Math.PI) < 1e-9);
  assert.ok(Math.abs(calculate(String(36 * Math.PI), 'From Volume (V)').radius - 3) < 1e-9);
  assert.equal(Object.is(calculate('-0').volume, 0), true);
  assert.match(format('3'), /Diameter \(d\)\s+: 6/);
  assert.throws(() => calculate('-2'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
