const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('mortgage computes exact monthly P&I and handles 0% APR', () => {
  const m = calculate('300000, 6%, 30');
  assert.equal(m.monthlyPayment, 1798.65);
  assert.equal(m.months, 360);

  const zero = calculate('120000, 0%, 10');
  assert.equal(zero.monthlyPayment, 1000);
  assert.equal(zero.totalInterest, 0);

  assert.match(format('350000, 6.5%, 30'), /Monthly P&I\s+: 2212\.24/);
  assert.throws(() => calculate('0, 5%, 30'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter "loan/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
