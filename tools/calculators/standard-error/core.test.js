const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('standard-error calculates SEM from raw data and summary stats', () => {
  const r = calculate('10, 12, 14, 16');
  assert.equal(r.mean, 13);
  assert.ok(Math.abs(r.sampleStdDev - Math.sqrt(20 / 3)) < 1e-12);
  assert.ok(Math.abs(r.standardError - Math.sqrt(20 / 3) / 2) < 1e-12);

  const sum = calculate('12, 16', 'From Summary (stdDev, n)');
  assert.equal(sum.standardError, 3);

  const z = calculate('5, 5, 5');
  assert.equal(Object.is(z.standardError, 0), true);
  assert.match(format('12, 15, 14, 10, 18, 16'), /Standard error/);
  assert.throws(() => calculate('42'), /between 2 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /between 2 and 500|Invalid number/);
  assert.throws(() => calculate('1,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
