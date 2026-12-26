const test = require('node:test');
const assert = require('node:assert/strict');
const { isoWeekToDate, MAX_INPUT_BYTES } = require('./core.js');
test('converts ISO week dates across year boundaries and 53-week years', () => {
  assert.equal(isoWeekToDate('2026-W01-1').date, '2025-12-29');
  assert.equal(isoWeekToDate('2026-W53-4').date, '2026-12-31');
  assert.throws(() => isoWeekToDate('2025-W53-1'), /52 ISO weeks/);
  assert.throws(() => isoWeekToDate('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
