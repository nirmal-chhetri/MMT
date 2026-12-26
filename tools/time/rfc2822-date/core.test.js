const test = require('node:test');
const assert = require('node:assert/strict');
const { convertRfc2822, MAX_INPUT_BYTES } = require('./core.js');
test('formats and parses RFC 2822 email dates with timezone offsets accurately', () => {
  const a = convertRfc2822('2026-06-15T14:30:00Z');
  assert.equal(a.rfc2822, 'Mon, 15 Jun 2026 14:30:00 +0000');
  const b = convertRfc2822('Mon, 15 Jun 2026 16:30:00 +0200');
  assert.equal(b.isoUtc, '2026-06-15T14:30:00.000Z');
});
test('rejects malformed dates and oversized input', () => {
  assert.throws(() => convertRfc2822('not a date'), /Unrecognized RFC 2822/);
  assert.throws(() => convertRfc2822('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
