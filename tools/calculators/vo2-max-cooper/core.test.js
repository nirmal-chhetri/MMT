const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('vo2-max-cooper computes exact Cooper formula across distance units', () => {
  const r = calculate('2400');
  assert.ok(Math.abs(r.vo2Max - (2400 - 504.9) / 44.73) < 1e-9);
  assert.equal(r.tier, 'Good');

  const km = calculate('2.4', 'Distance in Kilometers');
  assert.ok(Math.abs(km.vo2Max - r.vo2Max) < 1e-9);
  assert.match(format('2400'), /Estimated VO2 max: 42\.37/);
  assert.throws(() => calculate('200'), /between 600 m/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
