const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectIsoWeek, formatIsoWeek, MAX_INPUT_BYTES } = require('./core.js');

test('computes ISO-8601 weeks across 53-week years, year boundaries, leap years, and historical years', () => {
  // 2020 is a 53-week leap year
  const dec31 = inspectIsoWeek('2020-12-31');
  assert.equal(dec31.isoWeekString, '2020-W53-4');
  assert.equal(dec31.dayOfYear, 366);
  assert.equal(dec31.leapYear, true);
  assert.equal(dec31.quarter, 'Q4');

  // 2021-01-01 still belongs to ISO 2020-W53!
  assert.equal(inspectIsoWeek('2021-01-01').isoWeekString, '2020-W53-5');

  // 2025-12-29 belongs to ISO 2026-W01!
  assert.equal(inspectIsoWeek('2025-12-29').isoWeekString, '2026-W01-1');

  // 2026-12-31 is 2026-W53-4 (2026 starts on Thursday -> 53 ISO weeks)
  assert.equal(inspectIsoWeek('2026-12-31').isoWeekString, '2026-W53-4');
  assert.equal(inspectIsoWeek('2026-12-31').weeksInIsoYear, 53);

  // Historical year 0050
  assert.equal(inspectIsoWeek('0050-01-01').dayOfYear, 1);
  assert.equal(JSON.parse(formatIsoWeek('2026-07-04', 'JSON')).quarter, 'Q3');
});

test('rejects invalid calendar dates and oversized input', () => {
  assert.throws(() => inspectIsoWeek('2025-02-29'), /not a valid calendar date/);
  assert.throws(() => inspectIsoWeek('01/15/2026'), /YYYY-MM-DD/);
  assert.throws(() => inspectIsoWeek('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
