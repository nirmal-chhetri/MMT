const test = require('node:test');
const assert = require('node:assert/strict');
const { calcWorkHours, MAX_INPUT_BYTES } = require('./core.js');
test('sums standard and overnight shifts with break deductions accurately', () => {
  const r = calcWorkHours('Mon: 09:00 - 17:30, 30m\nNight: 22:00 - 06:00, 30m');
  assert.equal(r.shifts[0].netMinutes, 480);
  assert.equal(r.shifts[1].overnight, true);
  assert.equal(r.shifts[1].netMinutes, 450);
  assert.equal(r.totalFormatted, '15:30');
  assert.equal(r.totalDecimalHours, 15.5);
});
test('rejects breaks longer than shifts and oversized input', () => {
  assert.throws(() => calcWorkHours('09:00 - 10:00, 90m'), /exceeds shift/);
  assert.throws(() => calcWorkHours('09:00 - 17:00\n'.repeat(1500)), /16,384 byte limit/);
});
