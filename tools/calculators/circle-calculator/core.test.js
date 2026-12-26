const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('circle-calculator computes exact radius, diameter, circumference, and area', () => {
  const r = calculate('5');
  assert.equal(r.diameter, 10);
  assert.ok(Math.abs(r.circumference - 10 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.area - 25 * Math.PI) < 1e-10);
  assert.ok(Math.abs(calculate(String(25 * Math.PI), 'From Area (A)').radius - 5) < 1e-10);
  assert.equal(Object.is(calculate('-0').area, 0), true);
  assert.match(format('5'), /Diameter \(d\)\s+: 10/);
  assert.throws(() => calculate('-1'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
