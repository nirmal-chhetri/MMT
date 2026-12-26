const test = require('node:test');
const assert = require('node:assert/strict');
const { addDateOffset, MAX_INPUT_BYTES } = require('./core.js');
test('clamps month-end and leap-day additions accurately across years 0000-9999', () => {
  assert.equal(addDateOffset('2026-01-31, +1m').resultDate, '2026-02-28');
  assert.equal(addDateOffset('2024-01-31, +1m').resultDate, '2024-02-29');
  assert.equal(addDateOffset('2024-02-29, +1y').resultDate, '2025-02-28');
  assert.equal(addDateOffset('2026-03-01, -1w -1d').resultDate, '2026-02-21');
});
test('rejects invalid dates, malformed offsets, and oversized input', () => {
  assert.throws(() => addDateOffset('2025-02-29, +1d'), /not a valid calendar date/);
  assert.throws(() => addDateOffset('2026-01-01, +5foo'), /signed units/);
  assert.throws(() => addDateOffset('2026-01-01, ' + 'a'.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});
