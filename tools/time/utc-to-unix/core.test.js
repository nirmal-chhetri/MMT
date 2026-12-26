const test = require('node:test');
const assert = require('node:assert/strict');
const { utcToUnix, MAX_INPUT_BYTES } = require('./core.js');
test('converts UTC dates and datetimes into exact Unix seconds, ms, and ns', () => {
  assert.equal(utcToUnix('1970-01-01T00:00:00Z').unixSeconds, 0);
  assert.equal(utcToUnix('2023-11-14T22:13:20Z').unixSeconds, 1700000000);
  assert.equal(utcToUnix('2023-11-14T22:13:20.250Z').unixMs, 1700000000250);
});
test('rejects invalid calendar dates and oversized input', () => {
  assert.throws(() => utcToUnix('2025-02-29T00:00:00Z'), /Invalid calendar date/);
  assert.throws(() => utcToUnix('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
