const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('weighted-average computes weighted and unweighted means', () => {
  const r = calculate('90:0.3\n85:0.4\n95:0.3');
  assert.equal(r.totalWeight, 1);
  assert.equal(r.weightedAverage, 89.5);
  assert.equal(r.unweightedAverage, 90);

  const z = calculate('-0:1');
  assert.equal(Object.is(z.weightedAverage, 0), true);
  assert.match(format('90:0.3\n85:0.4\n95:0.3'), /Weighted average : 89\.5/);
  assert.throws(() => calculate('90:-1'), /cannot be negative/);
  assert.throws(() => calculate('90:0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /value:weight/);
  assert.throws(() => calculate('1:1\n'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
