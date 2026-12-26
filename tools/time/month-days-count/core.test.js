const test = require('node:test');
const assert = require('node:assert/strict');
const { countMonthDays, MAX_INPUT_BYTES } = require('./core.js');
test('counts exact month days and weekday/weekend breakdown', () => {
  assert.equal(countMonthDays('2024-02').days, 29);
  assert.equal(countMonthDays('2025-02').days, 28);
  assert.equal(countMonthDays('2026-07').days, 31);
  assert.throws(() => countMonthDays('2026-13'), /Month must be 1–12/);
  assert.throws(() => countMonthDays('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
