const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('annuity-payout computes ordinary and annuity-due payouts', () => {
  const z = calculate('120000, 0%, 10, 12');
  assert.equal(z.payout, 1000);
  assert.equal(z.totalInterest, 0);

  const ord = calculate('250000, 5%, 20, 12');
  const due = calculate('250000, 5%, 20, 12', 'Annuity Due (start of period)');
  assert.ok(Math.abs(ord.payout - 1649.8893) < 0.01);
  assert.ok(Math.abs(due.payout - ord.payout / (1 + 0.05 / 12)) < 1e-6);
  assert.match(format('250000, 5%, 20, 12'), /Periodic payout\s+: 1649\.89/);
  assert.throws(() => calculate('0, 5%, 10'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
