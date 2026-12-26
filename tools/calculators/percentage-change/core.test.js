const test = require('node:test');
const assert = require('node:assert/strict');
const {
  percentageChange,
  percentageDifference,
  reversePercentage,
  runPercentageChange,
  MAX_INPUT_BYTES
} = require('./core.js');

test('calculates percentage change, symmetric difference, and reverse percentage accurately', () => {
  const inc = percentageChange(80, 100);
  assert.equal(inc.percentChange, 25);
  assert.equal(inc.absoluteChange, 20);
  assert.equal(inc.direction, 'Increase');
  assert.equal(inc.multiplier, 1.25);

  const dec = percentageChange(100, 75);
  assert.equal(dec.percentChange, -25);
  assert.equal(dec.direction, 'Decrease');

  const diff = percentageDifference(80, 100);
  assert.equal(Number(diff.percentDifference.toFixed(6)), 22.222222);
  assert.equal(percentageDifference(0, 0).percentDifference, 0);

  const rev = reversePercentage(120, 20);
  assert.equal(rev.originalValue, 100);
  assert.equal(rev.changeAmount, 20);

  const revDisc = reversePercentage(80, -20);
  assert.equal(revDisc.originalValue, 100);
  assert.equal(revDisc.changeAmount, -20);

  assert.match(runPercentageChange('80 -> 100', 'Percentage change (old, new)'), /\+25%/);
});

test('rejects division by zero (old=0, reverse=-100%), invalid input, and oversized input', () => {
  assert.throws(() => percentageChange(0, 50), /cannot be 0/);
  assert.throws(() => reversePercentage(50, -100), /Cannot reverse a -100%/);
  assert.throws(() => runPercentageChange('only-one'), /Enter two numbers/);
  assert.throws(() => runPercentageChange('1'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
