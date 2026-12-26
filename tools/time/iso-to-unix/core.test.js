const test = require('node:test');
const assert = require('node:assert/strict');
const { isoToUnix, MAX_INPUT_BYTES } = require('./core.js');
test('applies positive and negative ISO-8601 timezone offsets accurately', () => {
  const ist = isoToUnix('2026-07-04T17:30:00+05:30');
  assert.equal(ist.normalizedUtc, '2026-07-04T12:00:00.000Z');
  const ny = isoToUnix('2026-07-04T08:00:00-04:00');
  assert.equal(ny.unixSeconds, ist.unixSeconds);
});
test('rejects invalid offsets and oversized input', () => {
  assert.throws(() => isoToUnix('2026-07-04T12:00:00+25:00'), /Invalid timezone offset/);
  assert.throws(() => isoToUnix('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
