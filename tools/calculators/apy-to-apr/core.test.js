const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('apy-to-apr recovers nominal APR accurately', () => {
  const m = calculate('6.16778118645%');
  assert.ok(Math.abs(m.apr - 6) < 1e-6);
  const c = calculate(String((Math.exp(0.06) - 1) * 100), 'Continuous');
  assert.ok(Math.abs(c.apr - 6) < 1e-9);
  assert.equal(Object.is(calculate('-0').apr, 0), true);
  assert.match(format('6.1678%'), /Nominal APR\s+: 6%/);
  assert.throws(() => calculate('-1%'), /between 0% and 1000%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
