const test = require('node:test');
const assert = require('node:assert/strict');
const { convertClockTime, MAX_INPUT_BYTES } = require('./core.js');
test('handles midnight, noon, 4-digit military, and 12-hour AM/PM accurately', () => {
  assert.equal(convertClockTime('00:00').time12, '12:00 AM');
  assert.equal(convertClockTime('12:00').time12, '12:00 PM');
  assert.equal(convertClockTime('12:00 AM').time24, '00:00');
  assert.equal(convertClockTime('12:00 PM').time24, '12:00');
  assert.equal(convertClockTime('1745').time12, '5:45 PM');
  assert.equal(convertClockTime('11:30:15 PM').time24, '23:30:15');
});
test('rejects invalid clock values and oversized input', () => {
  assert.throws(() => convertClockTime('24:00'), /between 00:00 and 23:59/);
  assert.throws(() => convertClockTime('13:00 PM'), /hour 1–12/);
  assert.throws(() => convertClockTime('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
