const test = require('node:test');
const assert = require('node:assert/strict');
const { convertSalary, formatSalary, MAX_INPUT_BYTES } = require('./core.js');

test('converts annual, monthly, biweekly, weekly, daily, and hourly rates accurately', () => {
  const fromAnnual = convertSalary('104000');
  assert.equal(fromAnnual.annual, 104000);
  assert.equal(fromAnnual.hourly, 50);
  assert.equal(fromAnnual.weekly, 2000);
  assert.equal(fromAnnual.biweekly, 4000);
  assert.equal(fromAnnual.daily, 400);
  assert.ok(Math.abs(fromAnnual.monthly - (104000 / 12)) < 1e-9);

  const fromHourly = convertSalary('50', 'Hourly to All');
  assert.equal(fromHourly.annual, 104000);

  const customHours = convertSalary('75000, 37.5, 50');
  assert.equal(customHours.annualHours, 1875);
  assert.equal(customHours.hourly, 40);

  const monthly = convertSalary('5000', 'Monthly to All');
  assert.equal(monthly.annual, 60000);

  const out = formatSalary('80000, 40');
  assert.match(out, /Annual\s+: 80000\.00/);
  assert.match(out, /Hourly\s+: 38\.46/);
  assert.match(out, /2080 hrs\/yr/);
});

test('normalizes -0 and rejects invalid amounts, schedules, HTML, and oversized inputs', () => {
  const z = convertSalary('-0');
  assert.equal(Object.is(z.annual, 0), true);
  assert.equal(Object.is(z.hourly, 0), true);
  assert.ok(!formatSalary('-0').includes('-0'));

  assert.throws(() => convertSalary(''), /Enter an amount/);
  assert.throws(() => convertSalary('-50000'), /cannot be negative/);
  assert.throws(() => convertSalary('50000, 0'), /Hours per week/);
  assert.throws(() => convertSalary('50000, 200'), /Hours per week/);
  assert.throws(() => convertSalary('50000, 40, 60'), /Weeks per year/);
  assert.throws(() => convertSalary('<b>sample</b>'), /valid number/);
  assert.throws(() => convertSalary('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
