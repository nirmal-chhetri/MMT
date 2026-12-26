const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('emergency-fund computes target reserve, coverage, and months to goal', () => {
  const r = calculate('3500, 6, 8000, 500');
  assert.equal(r.targetFund, 21000);
  assert.equal(r.shortfall, 13000);
  assert.equal(r.monthsToGoal, 26);

  const funded = calculate('3000, 3, 12000');
  assert.equal(funded.shortfall, 0);
  assert.equal(funded.monthsToGoal, 0);
  assert.equal(Object.is(calculate('3000, 3, -0').currentSavings, 0), true);
  assert.match(format('3500, 6, 8000, 500'), /Target reserve\s+: 21000\.00/);
  assert.throws(() => calculate('0, 6'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
