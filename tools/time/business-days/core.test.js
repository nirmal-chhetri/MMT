const test = require('node:test');
const assert = require('node:assert/strict');
const { countBusinessDays, addBusinessDays, runBusinessDays, MAX_INPUT_BYTES } = require('./core.js');

test('counts business days and weekend days accurately across months and leap years', () => {
  // Thu Jan 1 to Fri Jan 9, 2026 -> 6 business days (Fri 2, Mon 5, Tue 6, Wed 7, Thu 8, Fri 9)
  const jan = countBusinessDays('2026-01-01', '2026-01-09');
  assert.equal(jan.businessDays, 6);
  assert.equal(jan.inclusiveWeekdays, 7);
  assert.equal(jan.weekendDays, 2);
  assert.equal(jan.totalCalendarDays, 8);

  // Reversed dates yield negative businessDays
  const rev = countBusinessDays('2026-01-09', '2026-01-01');
  assert.equal(rev.reversed, true);
  assert.equal(rev.businessDays, -6);

  // Leap day 2024-02-29 (Thu) to 2024-03-04 (Mon) -> Fri Mar 1 + Mon Mar 4 = 2 business days
  const leap = countBusinessDays('2024-02-29', '2024-03-04');
  assert.equal(leap.businessDays, 2);
});

test('adds and subtracts N business days across weekends, leap days, and large offsets', () => {
  assert.equal(addBusinessDays('2026-01-01', 6).resultDate, '2026-01-09');
  assert.equal(addBusinessDays('2026-01-09', -6).resultDate, '2026-01-01');
  assert.equal(addBusinessDays('2026-01-03', 1).resultDate, '2026-01-05'); // Sat + 1 -> Mon
  assert.equal(addBusinessDays('2026-01-03', -1).resultDate, '2026-01-02'); // Sat - 1 -> Fri
  assert.equal(addBusinessDays('2026-01-03', 6).resultDate, '2026-01-12'); // Sat + 6 -> next Mon
  assert.equal(addBusinessDays('0050-06-15', 5).resultDate, '0050-06-22');
  assert.match(runBusinessDays('2026-01-01, +10', 'Add / subtract days'), /2026-01-15/);
});

test('rejects invalid dates, excessive offsets, and oversized input', () => {
  assert.throws(() => countBusinessDays('2025-02-29', '2025-03-01'), /not a valid calendar date/);
  assert.throws(() => addBusinessDays('2026-01-01', 100001), /between -100,000 and 100,000/);
  assert.throws(() => runBusinessDays('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
