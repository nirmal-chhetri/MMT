const test = require('node:test');
const assert = require('node:assert/strict');
const { calcAgeSeconds, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact age in days/seconds and 1-billion-second milestone date', () => {
  const r = calcAgeSeconds('2000-01-01, 2000-01-11');
  assert.equal(r.days, 10);
  assert.equal(r.seconds, 864000);
  assert.equal(r.billionSecondDate, '2031-09-09');
  assert.throws(() => calcAgeSeconds('2030-01-01, 2026-01-01'), /cannot be after/);
  assert.throws(() => calcAgeSeconds('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
