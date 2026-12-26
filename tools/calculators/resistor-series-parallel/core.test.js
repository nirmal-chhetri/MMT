const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('resistor-series-parallel computes exact series and parallel resistance', () => {
  const r = calculate('1k, 1k');
  assert.equal(r.seriesOhm, 2000);
  assert.equal(r.parallelOhm, 500);

  const r2 = calculate('100, 200, 200');
  assert.equal(r2.seriesOhm, 500);
  assert.equal(r2.parallelOhm, 50);
  assert.match(format('1k, 2.2k, 4.7k'), /Series \(R_ser\)\s+: 7\.9 kΩ/);
  assert.throws(() => calculate('0, 100'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid resistance/);
  assert.throws(() => calculate('1k,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
