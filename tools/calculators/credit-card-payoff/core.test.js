const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('credit-card-payoff computes payoff timeline and required payment', () => {
  const z = calculate('2400, 0%, 200');
  assert.equal(z.months, 12);
  assert.equal(z.totalInterest, 0);

  const r = calculate('5000, 19.99%, 200');
  assert.equal(r.months, 33);
  assert.ok(r.totalInterest > 1400 && r.totalInterest < 1600);

  const req = calculate('5000, 12%, 24', 'Monthly Needed (balance, apr%, months)');
  assert.ok(Math.abs(req.monthlyPayment - 235.3674) < 0.01);
  assert.match(format('5000, 19.99%, 200'), /Time to payoff/);
  assert.throws(() => calculate('5000, 24%, 90'), /exceed first-month interest/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
