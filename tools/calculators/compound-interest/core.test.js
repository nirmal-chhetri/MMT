const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateCompoundInterest, MAX_INPUT_BYTES } = require('./core.js');

test('computes compound interest across frequencies and with monthly contributions', () => {
  const annual = calculateCompoundInterest({ principal: 1000, annualRate: 10, years: 2, frequency: 'annually', monthlyContribution: 0 });
  assert.equal(annual.futureValue.toFixed(2), '1210.00');
  assert.equal(annual.totalContributed, 1000);
  assert.equal(annual.interestEarned.toFixed(2), '210.00');
  assert.equal(annual.effectiveAnnualRate.toFixed(2), '10.00');

  const monthly = calculateCompoundInterest({ principal: 10000, annualRate: 7, years: 10, frequency: 'monthly', monthlyContribution: 200 });
  assert.equal(monthly.totalContributed, 34000);
  assert.equal(monthly.futureValue.toFixed(2), '54713.58');
  assert.equal(monthly.interestEarned.toFixed(2), '20713.58');
});

test('handles 0% interest rate and daily/quarterly compounding cleanly', () => {
  const zero = calculateCompoundInterest({ principal: 5000, annualRate: 0, years: 5, frequency: 'daily', monthlyContribution: 100 });
  assert.equal(zero.futureValue, 11000);
  assert.equal(zero.totalContributed, 11000);
  assert.equal(zero.interestEarned, 0);
  assert.equal(Object.is(zero.interestEarned, 0), true);

  const q = calculateCompoundInterest({ principal: 1000, annualRate: 8, years: 1, frequency: 'quarterly', monthlyContribution: 0 });
  assert.equal(q.futureValue.toFixed(2), '1082.43');
});

test('rejects invalid frequency, prototype keys, out-of-range inputs, and oversized input', () => {
  assert.throws(() => calculateCompoundInterest({ principal: 1000, annualRate: 5, years: 1, frequency: 'toString' }), /daily, monthly, quarterly/);
  assert.throws(() => calculateCompoundInterest({ principal: -1, annualRate: 5, years: 1 }), /between 0 and 1 trillion/);
  assert.throws(() => calculateCompoundInterest({ principal: 1000, annualRate: 5, years: 0 }), /greater than 0/);
  assert.throws(() => calculateCompoundInterest({ principal: 1000, annualRate: 101, years: 1 }), /between 0% and 100%/);
  assert.throws(() => calculateCompoundInterest({ principal: '1'.repeat(MAX_INPUT_BYTES + 1), annualRate: 5, years: 1 }), /1,024 byte limit/);
});
