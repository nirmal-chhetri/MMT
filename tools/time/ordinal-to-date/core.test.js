const test = require('node:test');
const assert = require('node:assert/strict');
const { ordinalToDate, MAX_INPUT_BYTES } = require('./core.js');
test('converts ordinal dates to exact YYYY-MM-DD', () => {
  assert.equal(ordinalToDate('2024-061').date, '2024-03-01');
  assert.equal(ordinalToDate('2024-366').date, '2024-12-31');
  assert.throws(() => ordinalToDate('2025-366'), /must be 1–365/);
  assert.throws(() => ordinalToDate('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
