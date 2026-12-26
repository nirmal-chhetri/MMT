const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeUlid, MAX_INPUT_BYTES } = require('./core.js');
test('decodes ULID specification vector accurately into UTC timestamp and 80-bit hex', () => {
  const r = decodeUlid('01ARZ3NDEKTSV4RRFFQ69G5FAV');
  assert.equal(r.unixMs, 1469922850259);
  assert.equal(r.isoUtc, '2016-07-30T23:54:10.259Z');
  assert.equal(decodeUlid('01ARYZ6S41TSV4RRFFQ69G5FAV').unixMs, 1469918176385);
  assert.equal(r.randomHex.length, 20);
});
test('rejects invalid characters, overflow first char, and oversized input', () => {
  assert.throws(() => decodeUlid('80000000000000000000000000'), /overflow/);
  assert.throws(() => decodeUlid('01ARZ3NDEKTSV4RRFFQ69G5FAI'), /Invalid Crockford/);
  assert.throws(() => decodeUlid('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
