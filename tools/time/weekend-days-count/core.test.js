const test = require('node:test');
const assert = require('node:assert/strict');
const { countWeekends, MAX_INPUT_BYTES } = require('./core.js');
test('counts exact Saturdays, Sundays, and weekdays in O(1) time', () => {
  const r = countWeekends('2026-01-01, 2026-12-31');
  assert.equal(r.totalDaysInclusive, 365);
  assert.equal(r.weekendDays, 104);
  assert.equal(r.weekdays, 261);
  assert.throws(() => countWeekends('2026-01-01'), /startDate, endDate/);
  assert.throws(() => countWeekends('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
