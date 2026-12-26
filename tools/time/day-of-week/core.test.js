const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectDayOfWeek, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact weekday, ISO weekday, day of year, and Nth-in-month across leap years', () => {
  const r = inspectDayOfWeek('2026-07-04');
  assert.equal(r.weekday, 'Saturday');
  assert.equal(r.isoWeekday, 6);
  assert.equal(r.isWeekend, true);
  assert.equal(r.nthInMonth, '1st Saturday of July 2026');
  const feb29 = inspectDayOfWeek('2024-02-29');
  assert.equal(feb29.weekday, 'Thursday');
  assert.equal(feb29.dayOfYear, 60);
  assert.equal(feb29.isLastInMonth, true);
});
test('rejects invalid calendar dates and oversized input', () => {
  assert.throws(() => inspectDayOfWeek('2026-04-31'), /valid calendar date/);
  assert.throws(() => inspectDayOfWeek('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
