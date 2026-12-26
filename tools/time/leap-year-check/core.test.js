const test = require('node:test');
const assert = require('node:assert/strict');
const { checkLeapYear, MAX_SPAN } = require('./core.js');
test('applies Gregorian 4/100/400 rule and lists leap year ranges accurately', () => {
  assert.equal(checkLeapYear('2000').isLeap, true);
  assert.equal(checkLeapYear('1900').isLeap, false);
  assert.equal(checkLeapYear('2024').isLeap, true);
  assert.equal(checkLeapYear('2026').isLeap, false);
  assert.equal(checkLeapYear('2026').nextLeap, 2028);
  const r = checkLeapYear('1996-2004');
  assert.deepEqual(r.leapYears, [1996, 2000, 2004]);
});
test('rejects invalid years and spans over 2000 years', () => {
  assert.throws(() => checkLeapYear('0'), /between 1 and 9999/);
  assert.throws(() => checkLeapYear(`1-${MAX_SPAN + 2}`), /cannot exceed/);
});
