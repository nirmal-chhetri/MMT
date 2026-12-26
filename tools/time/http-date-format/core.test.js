const test = require('node:test');
const assert = require('node:assert/strict');
const { convertHttpDate, MAX_INPUT_BYTES } = require('./core.js');
test('formats and parses RFC 9110 IMF-fixdate HTTP dates accurately', () => {
  const a = convertHttpDate('2026-06-15T14:30:00Z');
  assert.equal(a.imfFixdate, 'Mon, 15 Jun 2026 14:30:00 GMT');
  const b = convertHttpDate('Last-Modified: Mon, 15 Jun 2026 14:30:00 GMT');
  assert.equal(b.isoUtc, '2026-06-15T14:30:00.000Z');
});
test('rejects non-GMT IMF dates and oversized input', () => {
  assert.throws(() => convertHttpDate('Mon, 15 Jun 2026 14:30:00 PST'), /IMF-fixdate/);
  assert.throws(() => convertHttpDate('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
