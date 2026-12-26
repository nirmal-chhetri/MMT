const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('freelance-rate computes gross target, hourly, and day rates', () => {
  const r = calculate('75000, 0, 1000, 25%');
  assert.equal(r.grossNeeded, 100000);
  assert.equal(r.hourlyRate, 100);
  assert.equal(r.dayRate, 800);
  assert.equal(Object.is(calculate('-0, 0, 1000, 0%').hourlyRate, 0), true);
  assert.match(format('90000, 12000, 1200, 28%'), /Hourly rate\s+: 118\.06/);
  assert.throws(() => calculate('90000, 0, 1000, 100%'), /less than 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
