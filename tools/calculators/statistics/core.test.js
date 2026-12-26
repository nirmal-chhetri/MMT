const test = require('node:test');
const assert = require('node:assert/strict');
const { computeStatistics, formatStatistics, MAX_INPUT_BYTES } = require('./core.js');

test('computes mean, median, mode, quartiles, variance, and pop/sample std dev accurately', () => {
  const res = computeStatistics('2, 4, 4, 4, 5, 5, 7, 9');
  assert.equal(res.count, 8);
  assert.equal(res.sum, 40);
  assert.equal(res.mean, 5);
  assert.equal(res.median, 4.5);
  assert.deepEqual(res.modes, [4]);
  assert.equal(res.modeFrequency, 3);
  assert.equal(res.min, 2);
  assert.equal(res.max, 9);
  assert.equal(res.range, 7);
  assert.equal(res.popVariance, 4);
  assert.equal(res.popStdDev, 2);
  assert.equal(Number(res.sampleVariance.toFixed(6)), 4.571429);

  // Single value: sample variance/stdDev is null, modes empty
  const single = computeStatistics('42');
  assert.equal(single.sampleVariance, null);
  assert.equal(single.sampleStdDev, null);
  assert.deepEqual(single.modes, []);
  assert.equal(JSON.parse(formatStatistics('10 20 30 40 50', 'JSON')).q1, 20);
  assert.equal(JSON.parse(formatStatistics('10 20 30 40 50', 'JSON')).q3, 40);
});

test('rejects invalid tokens, empty input, and oversized payloads', () => {
  assert.throws(() => computeStatistics('   '), /Enter numbers/);
  assert.throws(() => computeStatistics('10, abc, 20'), /Invalid number/);
  assert.throws(() => computeStatistics('1 '.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});
