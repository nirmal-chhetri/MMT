const test = require('node:test');
const assert = require('node:assert/strict');
const { findFriday13, MAX_INPUT_BYTES } = require('./core.js');
test('finds exact Friday the 13th dates for 2026', () => {
  assert.deepEqual(findFriday13('2026').dates, ['2026-02-13','2026-03-13','2026-11-13']);
  assert.throws(() => findFriday13('2000-2200'), /span <= 100/);
  assert.throws(() => findFriday13('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
