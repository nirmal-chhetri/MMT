const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('net-profit-margin computes exact margin and expense ratio', () => {
  const r = calculate('250000, 42500');
  assert.equal(r.marginPct, 17);
  assert.equal(r.totalExpenses, 207500);

  const exp = calculate('250000, 207500', 'From Expenses (revenue, totalExpenses)');
  assert.equal(exp.netIncome, 42500);
  assert.equal(exp.marginPct, 17);
  assert.equal(Object.is(calculate('100, -0').marginPct, 0), true);
  assert.match(format('250000, 42500'), /Net profit margin: 17%/);
  assert.throws(() => calculate('0, 100'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
