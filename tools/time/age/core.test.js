const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateAge, parseIsoDate, MAX_INPUT_BYTES } = require('./core.js');

test('calculates exact age, total days/weeks/months, weekday, and next birthday countdown', () => {
  const res = calculateAge('1995-06-15', '2026-01-10');
  assert.equal(res.years, 30);
  assert.equal(res.months, 6);
  assert.equal(res.days, 26);
  assert.equal(res.ageText, '30 years, 6 months, 26 days');
  assert.equal(res.totalMonths, 366);
  assert.equal(res.bornWeekday, 'Thursday');
  assert.equal(res.nextBirthdayDate, '2026-06-15');
  assert.equal(res.daysUntilBirthday, 156);

  const sameDay = calculateAge('2000-05-01', '2026-05-01');
  assert.equal(sameDay.years, 26);
  assert.equal(sameDay.daysUntilBirthday, 0);
  assert.equal(sameDay.nextBirthdayText, 'Today!');
});

test('handles Feb 29 leap-day births across leap and non-leap years and historical years 0000-0099', () => {
  const beforeObs = calculateAge('2000-02-29', '2026-02-28');
  assert.equal(beforeObs.years, 25);
  assert.equal(beforeObs.months, 11);
  assert.equal(beforeObs.days, 30);
  assert.equal(beforeObs.daysUntilBirthday, 1);
  assert.equal(beforeObs.nextBirthdayDate, '2026-03-01');
  assert.equal(beforeObs.nextBirthdayObserved, true);

  const onObs = calculateAge('2000-02-29', '2026-03-01');
  assert.equal(onObs.years, 26);
  assert.equal(onObs.months, 0);
  assert.equal(onObs.days, 0);
  assert.equal(onObs.daysUntilBirthday, 0);

  const leapBday = calculateAge('2000-02-29', '2028-02-29');
  assert.equal(leapBday.years, 28);
  assert.equal(leapBday.daysUntilBirthday, 0);
  assert.equal(leapBday.nextBirthdayObserved, false);

  const historic = calculateAge('0050-06-15', '0080-06-15');
  assert.equal(historic.years, 30);
  assert.equal(historic.daysUntilBirthday, 0);
});

test('rejects future DOB, invalid calendar dates, and oversized input', () => {
  assert.throws(() => calculateAge('2030-01-01', '2026-01-01'), /on or before/);
  assert.throws(() => parseIsoDate('2025-02-29'), /not a valid calendar date/);
  assert.throws(() => parseIsoDate('0005-02-29'), /not a valid calendar date/);
  assert.throws(() => calculateAge('1'.repeat(MAX_INPUT_BYTES + 1), '2026-01-01'), /1,024 byte limit/);
});
