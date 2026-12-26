const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('due-date-calc computes exact UTC Naegele due date and rejects invalid dates', () => {
  const r = calculate('2025-03-01');
  assert.equal(r.dueDate, '2025-12-06');
  assert.equal(r.conceptionDate, '2025-03-15');

  const conc = calculate('2025-03-15', 'From Conception Date (YYYY-MM-DD)');
  assert.equal(conc.dueDate, '2025-12-06');

  const longCycle = calculate('2025-03-01, 32');
  assert.equal(longCycle.dueDate, '2025-12-10');
  assert.match(format('2025-03-01'), /Estimated due\s+: 2025-12-06/);
  assert.throws(() => calculate('2025-02-30'), /Invalid calendar date/);
  assert.throws(() => calculate('<b>sample</b>'), /YYYY-MM-DD/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
