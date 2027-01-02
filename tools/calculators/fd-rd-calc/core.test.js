const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('calculateFD computes quarterly compounding maturity and handles 0% rate', () => {
  const res = core.calculateFD({ principal: 100000, annualRate: 8, years: 2, compoundingPerYear: 4 });
  // 100000 * (1.02)^8 = 117165.94
  assert.equal(res.maturity, 117165.94);
  assert.equal(res.interest, 17165.94);
  assert.equal(res.effectiveYieldPct, 8.24);
  assert.equal(res.schedule.length, 2);

  const zero = core.calculateFD({ principal: 50000, annualRate: 0, years: 3, compoundingPerYear: 4 });
  assert.equal(zero.maturity, 50000);
  assert.equal(zero.interest, 0);
  assert.throws(() => core.calculateFD({ principal: -1, annualRate: 5, years: 1 }), /positive/);
});

test('calculateRD computes quarterly-compounded recurring deposit maturity and handles 0% rate', () => {
  const res = core.calculateRD({ monthlyDeposit: 1000, annualRate: 8, months: 12 });
  assert.equal(res.invested, 12000);
  assert.ok(res.maturity > 12500 && res.maturity < 12600);
  assert.equal(res.schedule.length, 1);

  const zero = core.calculateRD({ monthlyDeposit: 1000, annualRate: 0, months: 12 });
  assert.equal(zero.maturity, 12000);
  assert.equal(zero.interest, 0);
  assert.throws(() => core.calculateRD({ monthlyDeposit: 1000, annualRate: 6, months: 0 }), /between 1 and 600/);
});
