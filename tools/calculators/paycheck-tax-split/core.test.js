const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('paycheck-tax-split computes tax buckets and take-home pay', () => {
  const r = calculate('4000, 15%, 5%, 7.65%');
  assert.equal(r.federal, 600);
  assert.equal(r.state, 200);
  assert.equal(r.fica, 306);
  assert.equal(r.netPay, 2894);

  const pre = calculate('4000, 10%, 5%, 7.65%, 10%');
  assert.equal(pre.preTax, 400);
  assert.equal(pre.federal, 360);
  assert.equal(Object.is(calculate('-0, 10%, 0%, 0%').netPay, 0), true);
  assert.match(format('4000, 15%, 5%, 7.65%'), /Net take-home\s+: 2894\.00/);
  assert.throws(() => calculate('4000, 60%, 30%, 20%'), /total <= 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 5 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
