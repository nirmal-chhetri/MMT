const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('confidence-interval calculates SE, MOE, and bounds accurately', () => {
  const r = calculate('50, 10, 100');
  assert.equal(r.standardError, 1);
  assert.ok(Math.abs(r.marginOfError - 1.9599639845) < 1e-6);
  assert.ok(Math.abs(r.lower - 48.040036) < 1e-5);
  assert.ok(Math.abs(r.upper - 51.959964) < 1e-5);

  const z = calculate('-0, 0, 25');
  assert.equal(Object.is(z.lower, 0), true);
  assert.match(format('50, 10, 100'), /Standard error\s+: 1/);
  assert.throws(() => calculate('50, 10, 0'), /integer >= 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
