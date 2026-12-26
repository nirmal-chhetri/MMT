const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('savings-goal computes time to goal and required monthly deposit', () => {
  const zero = calculate('12000, 500, 0%');
  assert.equal(zero.months, 24);
  assert.equal(zero.interestEarned, 0);

  const withRate = calculate('25000, 500, 4.5%');
  assert.ok(withRate.months < 50 && withRate.interestEarned > 0);

  const req = calculate('12000, 24, 0%', 'Monthly Needed (goal, months, apr%)');
  assert.equal(req.monthlyDeposit, 500);
  assert.match(format('25000, 500, 4.5%'), /Time to goal/);
  assert.throws(() => calculate('0, 500, 4%'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
