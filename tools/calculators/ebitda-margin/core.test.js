const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ebitda-margin calculates direct and component-based EBITDA margin', () => {
  const r = calculate('500000, 115000');
  assert.equal(r.ebitdaMarginPct, 23);

  const comp = calculate('500000, 90000, 25000', 'From Components (revenue, opIncome, deprecAmort)');
  assert.equal(comp.ebitda, 115000);
  assert.equal(comp.ebitdaMarginPct, 23);
  assert.equal(Object.is(calculate('1000, -0').ebitdaMarginPct, 0), true);
  assert.match(format('500000, 115000'), /EBITDA margin\s+: 23%/);
  assert.throws(() => calculate('0, 100'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
