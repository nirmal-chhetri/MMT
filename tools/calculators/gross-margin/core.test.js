const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('gross-margin computes gross profit, margin %, and markup %', () => {
  const r = calculate('120000, 72000');
  assert.equal(r.grossProfit, 48000);
  assert.equal(r.grossMarginPct, 40);
  assert.ok(Math.abs(r.markupPct - 66.6666666667) < 1e-6);

  const zeroCogs = calculate('100, -0');
  assert.equal(Object.is(zeroCogs.cogs, 0), true);
  assert.equal(zeroCogs.markupPct, null);
  assert.match(format('120000, 72000'), /Gross margin\s+: 40%/);
  assert.throws(() => calculate('0, 50'), /Revenue must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
