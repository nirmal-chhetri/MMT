const test = require('node:test');
const assert = require('node:assert/strict');
const { dateDiff, parseIsoDate, MAX_INPUT_BYTES } = require('./core.js');

test('calculates exact calendar years/months/days across leap years and month boundaries', () => {
  const leap = dateDiff('2024-02-28', '2024-03-01');
  assert.equal(leap.totalDays, 2);
  assert.equal(leap.calendarText, '2 days');

  const span = dateDiff('2024-01-31', '2026-03-15');
  assert.equal(span.years, 2);
  assert.equal(span.months, 1);
  assert.equal(span.days, 12);
  assert.equal(span.totalDays, 774);
  assert.equal(span.totalHours, 18576);
});

test('handles reversed date ranges and identical dates', () => {
  const rev = dateDiff('2026-05-10', '2026-04-10');
  assert.equal(rev.direction, -1);
  assert.equal(rev.calendarText, '-1 month');
  assert.equal(rev.totalDays, 30);

  const same = dateDiff('2026-01-01', '2026-01-01');
  assert.equal(same.direction, 0);
  assert.equal(same.totalDays, 0);
  assert.equal(same.calendarText, '0 days');
});

test('rejects invalid calendar dates and oversized inputs', () => {
  assert.throws(() => parseIsoDate('2026-02-30'), /not a valid calendar date/);
  assert.throws(() => parseIsoDate('2026/01/01'), /YYYY-MM-DD/);
  assert.throws(() => parseIsoDate('2'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});

test('regression: month-end borrowing across February never yields negative days', () => {
  const leapJanToMar = dateDiff('2024-01-31', '2024-03-01');
  assert.equal(leapJanToMar.totalDays, 30);
  assert.ok(leapJanToMar.years >= 0 && leapJanToMar.months >= 0 && leapJanToMar.days >= 0, `unexpected negative component: ${JSON.stringify(leapJanToMar)}`);
  assert.doesNotMatch(leapJanToMar.calendarText, /-\d+/);

  const nonLeapJanToMar = dateDiff('2025-01-31', '2025-03-01');
  assert.equal(nonLeapJanToMar.totalDays, 29);
  assert.ok(nonLeapJanToMar.years >= 0 && nonLeapJanToMar.months >= 0 && nonLeapJanToMar.days >= 0, `unexpected negative component: ${JSON.stringify(nonLeapJanToMar)}`);
  assert.doesNotMatch(nonLeapJanToMar.calendarText, /-\d+/);
});

test('regression: supports historical years 0000-0099 without 1900 Date.UTC offset bug', () => {
  const span = dateDiff('0050-06-15', '0051-06-15');
  assert.equal(span.years, 1);
  assert.equal(span.months, 0);
  assert.equal(span.days, 0);
  assert.equal(span.totalDays, 365);

  const leap0004 = dateDiff('0004-02-28', '0004-03-01');
  assert.equal(leap0004.totalDays, 2);
  assert.throws(() => parseIsoDate('0005-02-29'), /not a valid calendar date/);
});
