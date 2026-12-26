const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTimestamp, MAX_INPUT_BYTES } = require('./core.js');

test('converts Unix seconds, milliseconds, and ISO 8601 strings deterministically', () => {
  const fromSec = parseTimestamp('1700000000');
  assert.equal(fromSec.epochSeconds, 1700000000);
  assert.equal(fromSec.epochMs, 1700000000000);
  assert.equal(fromSec.isoUtc, '2023-11-14T22:13:20.000Z');

  const fromMs = parseTimestamp('1700000000123');
  assert.equal(fromMs.epochSeconds, 1700000000);
  assert.equal(fromMs.epochMs, 1700000000123);
  assert.equal(fromMs.isoUtc, '2023-11-14T22:13:20.123Z');

  const fromIso = parseTimestamp('2026-03-01T00:00:00Z');
  assert.equal(fromIso.epochSeconds, 1772323200);
});

test('supports explicit unit override and negative pre-epoch timestamps', () => {
  const smallMs = parseTimestamp('1000', 'milliseconds');
  assert.equal(smallMs.isoUtc, '1970-01-01T00:00:01.000Z');

  const preEpoch = parseTimestamp('-86400', 'seconds');
  assert.equal(preEpoch.isoUtc, '1969-12-31T00:00:00.000Z');
});

test('rejects invalid inputs, out-of-range timestamps, and oversized payloads', () => {
  assert.throws(() => parseTimestamp('not-a-date'), /valid Unix timestamp/);
  assert.throws(() => parseTimestamp('99999999999999999', 'milliseconds'), /outside the valid/);
  assert.throws(() => parseTimestamp('1'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});

test('regression: floors pre-epoch sub-second timestamps, avoids -0, and rejects permissive garbage dates', () => {
  const sub = parseTimestamp('1969-12-31T23:59:59.500Z');
  assert.equal(sub.epochMs, -500);
  assert.equal(sub.epochSeconds, -1);

  const sub2 = parseTimestamp('1969-12-31T23:59:58.500Z');
  assert.equal(sub2.epochSeconds, -2);

  const negZero = parseTimestamp('-0');
  assert.equal(Object.is(negZero.epochSeconds, 0), true);
  assert.equal(Object.is(negZero.epochMs, 0), true);

  assert.equal(parseTimestamp('Wed, 31 Dec 1969 23:59:59 GMT').epochSeconds, -1);
  assert.throws(() => parseTimestamp('abc 1'), /valid Unix timestamp/);
  assert.throws(() => parseTimestamp('foo 2026'), /valid Unix timestamp/);
  assert.throws(() => parseTimestamp('2026-02-30T00:00:00Z'), /valid Unix timestamp/);
});
