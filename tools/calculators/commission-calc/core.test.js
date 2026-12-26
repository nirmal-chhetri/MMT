const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('commission-calc calculates commission and total compensation', () => {
  const r = calculate('50000, 7.5%, 2000');
  assert.equal(r.commission, 3750);
  assert.equal(r.totalEarnings, 5750);
  assert.equal(r.effectiveRatePct, 11.5);

  const only = calculate('50000, 7.5%, 2000', 'Commission Only');
  assert.equal(only.totalEarnings, 3750);
  assert.equal(Object.is(calculate('-0, 5%').commission, 0), true);
  assert.match(format('50000, 7.5%, 2000'), /Total earnings\s+: 5750\.00/);
  assert.throws(() => calculate('-100, 5%'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
