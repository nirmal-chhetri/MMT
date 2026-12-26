const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('geometric-mean computes exact log-sum geometric mean', () => {
  const r = calculate('4, 16, 64');
  assert.ok(Math.abs(r.geometricMean - 16) < 1e-12);
  assert.equal(r.arithmeticMean, 28);
  assert.match(format('4, 16, 64'), /Geometric mean\s+: 16/);
  assert.throws(() => calculate('4, 0, 16'), /all values to be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('2,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
