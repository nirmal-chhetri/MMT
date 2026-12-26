const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dividend-yield computes yield percentage and income breakdown', () => {
  const r = calculate('80, 3.20, 100');
  assert.equal(r.yieldPct, 4);
  assert.equal(r.annualIncome, 320);
  assert.equal(r.quarterlyIncome, 80);
  assert.equal(Object.is(calculate('80, -0, 10').yieldPct, 0), true);
  assert.match(format('80, 3.20, 100'), /Dividend yield\s+: 4%/);
  assert.throws(() => calculate('0, 3.20'), /Share price must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
