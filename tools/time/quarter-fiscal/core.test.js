const test = require('node:test');
const assert = require('node:assert/strict');
const { findQuarter, MAX_INPUT_BYTES } = require('./core.js');
test('computes calendar Q1-Q4 and custom fiscal year quarters accurately', () => {
  const usFed = findQuarter('2026-10-15, 10');
  assert.equal(usFed.calendar.quarter, 'Q4 2026');
  assert.equal(usFed.fiscal.quarter, 'FQ1 FY2027');
  assert.equal(usFed.fiscal.start, '2026-10-01');
  assert.equal(usFed.fiscal.end, '2026-12-31');
  assert.equal(usFed.fiscal.dayInQuarter, 15);
  const aprFy = findQuarter('2026-02-15, 4');
  assert.equal(aprFy.fiscal.quarter, 'FQ4 FY2026');
  assert.equal(aprFy.fiscal.start, '2026-01-01');
  assert.equal(aprFy.fiscal.end, '2026-03-31');
});
test('rejects invalid start months and oversized input', () => {
  assert.throws(() => findQuarter('2026-05-01, 13'), /integer 1–12/);
  assert.throws(() => findQuarter('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
