const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('present-value discounts future sums accurately', () => {
  const r = calculate('1210, 10%, 2');
  assert.ok(Math.abs(r.presentValue - 1000) < 1e-9);
  assert.ok(Math.abs(r.discountAmount - 210) < 1e-9);
  assert.equal(Object.is(calculate('-0, 5%, 10').presentValue, 0), true);
  assert.match(format('10000, 5%, 10'), /Present value\s+: 6139\.13/);
  assert.throws(() => calculate('10000, -100%, 5'), /Rate must be/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
