const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('debt-to-income computes back-end and front-end DTI accurately', () => {
  const r = calculate('1800, 6000, 1200');
  assert.equal(r.dtiPct, 30);
  assert.equal(r.frontEndPct, 20);
  assert.equal(r.remainingIncome, 4200);
  assert.match(r.tier, /Healthy/);
  assert.equal(Object.is(calculate('-0, 5000').dtiPct, 0), true);
  assert.match(format('1850, 6500'), /Back-end DTI/);
  assert.throws(() => calculate('500, 0'), /Income must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
