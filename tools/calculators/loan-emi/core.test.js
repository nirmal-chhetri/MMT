const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateLoanEmi, MAX_INPUT_BYTES } = require('./core.js');

test('calculates standard mortgage EMI, total interest, and total payment accurately', () => {
  const res = calculateLoanEmi({ principal: 250000, annualRate: 6, tenure: 30, tenureUnit: 'years' });
  assert.equal(res.months, 360);
  assert.equal(res.monthlyEmi.toFixed(2), '1498.88');
  assert.equal(res.totalPayment.toFixed(2), '539595.47');
  assert.equal(res.totalInterest.toFixed(2), '289595.47');
});

test('handles 0% zero-interest financing and monthly tenures without division by zero', () => {
  const zero = calculateLoanEmi({ principal: 12000, annualRate: 0, tenure: 24, tenureUnit: 'months' });
  assert.equal(zero.monthlyEmi, 500);
  assert.equal(zero.totalInterest, 0);
  assert.equal(zero.totalPayment, 12000);
  assert.equal(Object.is(zero.totalInterest, 0), true);

  const halfYr = calculateLoanEmi({ principal: 1800, annualRate: 0, tenure: 1.5, tenureUnit: 'years' });
  assert.equal(halfYr.months, 18);
  assert.equal(halfYr.monthlyEmi, 100);
});

test('rejects invalid principal, negative/high rate, bad tenure, and oversized input', () => {
  assert.throws(() => calculateLoanEmi({ principal: 0, annualRate: 5, tenure: 10 }), /greater than 0/);
  assert.throws(() => calculateLoanEmi({ principal: 1000, annualRate: -1, tenure: 10 }), /between 0% and 100%/);
  assert.throws(() => calculateLoanEmi({ principal: 1000, annualRate: 101, tenure: 10 }), /between 0% and 100%/);
  assert.throws(() => calculateLoanEmi({ principal: 1000, annualRate: 5, tenure: 1.5, tenureUnit: 'months' }), /whole number of months/);
  assert.throws(() => calculateLoanEmi({ principal: 1000, annualRate: 5, tenure: 101, tenureUnit: 'years' }), /between 1 and 1200/);
  assert.throws(() => calculateLoanEmi({ principal: '1'.repeat(MAX_INPUT_BYTES + 1), annualRate: 5, tenure: 10 }), /1,024 byte limit/);
});
