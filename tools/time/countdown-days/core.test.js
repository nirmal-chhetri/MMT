const test = require('node:test');
const assert = require('node:assert/strict');
const { countdownDays, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact UTC future, same-day, and past countdowns across leap years', () => {
  const f = countdownDays('2027-01-01, 2026-07-04');
  assert.equal(f.deltaDays, 181);
  assert.equal(f.weeks, 25);
  assert.equal(f.remainderDays, 6);
  assert.equal(countdownDays('2024-03-01, 2024-02-28').deltaDays, 2);
  assert.equal(countdownDays('2026-05-01, 2026-05-01').deltaDays, 0);
  assert.equal(countdownDays('2026-01-01, 2026-01-11').deltaDays, -10);
});
test('rejects invalid dates and oversized input', () => {
  assert.throws(() => countdownDays('2026-13-01'), /valid calendar date/);
  assert.throws(() => countdownDays('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
