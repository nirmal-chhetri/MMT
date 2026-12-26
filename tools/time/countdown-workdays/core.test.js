const test = require('node:test');
const assert = require('node:assert/strict');
const { countWorkdaysRemaining, MAX_INPUT_BYTES } = require('./core.js');
test('counts business workdays excluding weekends and explicit holidays', () => {
  const r = countWorkdaysRemaining('2026-07-10, 2026-07-01, 2026-07-03');
  assert.equal(r.workdays, 6);
  assert.equal(r.skippedHolidays, 1);
  assert.throws(() => countWorkdaysRemaining('bad-date'), /YYYY-MM-DD/);
  assert.throws(() => countWorkdaysRemaining('2026-01-01,' + '2026-01-02,'.repeat(250)), /2,048 byte limit/);
});
