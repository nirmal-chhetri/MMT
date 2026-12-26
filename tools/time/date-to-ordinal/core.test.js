const test = require('node:test');
const assert = require('node:assert/strict');
const { dateToOrdinal, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact leap and non-leap day-of-year ordinals', () => {
  assert.equal(dateToOrdinal('2024-03-01').ordinalIso, '2024-061');
  assert.equal(dateToOrdinal('2025-03-01').ordinalIso, '2025-060');
  assert.throws(() => dateToOrdinal('2025-02-29'), /valid calendar date/);
  assert.throws(() => dateToOrdinal('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
