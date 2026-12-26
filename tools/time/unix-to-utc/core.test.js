const test = require('node:test');
const assert = require('node:assert/strict');
const { unixToUtc, MAX_INPUT_BYTES } = require('./core.js');
test('converts Unix seconds and milliseconds to exact ISO-8601 UTC', () => {
  assert.equal(unixToUtc('0').isoUtc, '1970-01-01T00:00:00.000Z');
  assert.equal(unixToUtc('1700000000').isoUtc, '2023-11-14T22:13:20.000Z');
  assert.equal(unixToUtc('1700000000500', 'Milliseconds').isoUtc, '2023-11-14T22:13:20.500Z');
});
test('rejects invalid timestamps and oversized input', () => {
  assert.throws(() => unixToUtc('not-a-num'), /numeric Unix timestamp/);
  assert.throws(() => unixToUtc('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
