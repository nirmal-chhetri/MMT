const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('z-score-calc computes exact z-score and normal CDF probabilities', () => {
  const r = calculate('85, 75, 5');
  assert.equal(r.z, 2);
  assert.ok(Math.abs(r.leftTail - 0.9772499) < 1e-5);
  assert.ok(Math.abs(r.twoTailed - 0.04550026) < 1e-5);

  const mid = calculate('50, 50, 10');
  assert.equal(Object.is(mid.z, 0), true);
  assert.ok(Math.abs(mid.percentile - 50) < 1e-6);
  assert.match(format('85, 75, 5'), /Z-score\s+: 2/);
  assert.throws(() => calculate('85, 75, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
