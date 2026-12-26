const test = require('node:test');
const assert = require('node:assert/strict');
const { unixMsToIso, MAX_INPUT_BYTES } = require('./core.js');
test('preserves exact subsecond milliseconds when formatting ISO-8601 UTC', () => {
  const r = unixMsToIso('1700000000123');
  assert.equal(r.isoUtc, '2023-11-14T22:13:20.123Z');
  assert.equal(r.subsecondMs, 123);
  assert.equal(unixMsToIso('0').isoUtc, '1970-01-01T00:00:00.000Z');
});
test('rejects non-integers and oversized input', () => {
  assert.throws(() => unixMsToIso('12.34'), /integer Unix epoch/);
  assert.throws(() => unixMsToIso('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
