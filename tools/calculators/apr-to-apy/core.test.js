const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('apr-to-apy converts nominal APR across compounding frequencies', () => {
  const m = calculate('6%');
  assert.ok(Math.abs(m.apy - ((Math.pow(1 + 0.06 / 12, 12) - 1) * 100)) < 1e-9);
  const c = calculate('6%', 'Continuous');
  assert.ok(Math.abs(c.apy - ((Math.exp(0.06) - 1) * 100)) < 1e-9);
  assert.equal(Object.is(calculate('-0').apy, 0), true);
  assert.match(format('6%'), /Effective APY\s+: 6\.1678%/);
  assert.throws(() => calculate('-2%'), /between 0% and 500%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
