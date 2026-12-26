const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('overtime-pay calculates 1.5x, 2x, and custom multipliers', () => {
  const r = calculate('25, 40, 8');
  assert.equal(r.regularPay, 1000);
  assert.equal(r.overtimeRate, 37.5);
  assert.equal(r.overtimePay, 300);
  assert.equal(r.totalPay, 1300);

  const dbl = calculate('25, 40, 8', '2.0× Double Time');
  assert.equal(dbl.overtimePay, 400);
  assert.equal(dbl.totalPay, 1400);
  assert.equal(Object.is(calculate('-0, 0, 0').totalPay, 0), true);
  assert.match(format('25, 40, 8'), /Total gross pay\s+: 1300\.00/);
  assert.throws(() => calculate('-5, 40, 8'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
