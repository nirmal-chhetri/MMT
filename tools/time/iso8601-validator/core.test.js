const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIso8601, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 8601 calendar, datetime, ordinal, week dates, and durations strictly', () => {
  assert.equal(validateIso8601('2026-07-04T14:30:00Z').valid, true);
  assert.equal(validateIso8601('2025-02-29').valid, false);
  assert.equal(validateIso8601('2024-366').valid, true);
  assert.equal(validateIso8601('2025-366').valid, false);
  assert.equal(validateIso8601('2026-W53-4').valid, true);
  assert.equal(validateIso8601('2025-W53-1').valid, false);
  assert.equal(validateIso8601('P1Y2M3DT4H5M6S').valid, true);
  assert.equal(validateIso8601('PT').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIso8601('2'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
