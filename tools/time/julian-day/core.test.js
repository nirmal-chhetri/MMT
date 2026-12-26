const test = require('node:test');
const assert = require('node:assert/strict');
const { convertJulian, MAX_INPUT_BYTES } = require('./core.js');
test('matches astronomical J2000.0 and Unix epoch Julian Day standards bidirectionally', () => {
  const j2k = convertJulian('2000-01-01T12:00:00Z');
  assert.equal(j2k.jd, 2451545);
  assert.equal(j2k.jdn, 2451545);
  assert.equal(j2k.mjd, 51544.5);
  assert.equal(convertJulian('2451545').isoUtc, '2000-01-01T12:00:00Z');
  const unix = convertJulian('1970-01-01T00:00:00Z');
  assert.equal(unix.jd, 2440587.5);
  assert.equal(unix.unixSeconds, 0);
  assert.equal(convertJulian('51544', 'MJD to Date').isoUtc, '2000-01-01T00:00:00Z');
});
test('rejects invalid dates, out-of-range JDs, and oversized input', () => {
  assert.throws(() => convertJulian('2025-02-29'), /valid calendar date/);
  assert.throws(() => convertJulian('99999999'), /within years 0000–9999/);
  assert.throws(() => convertJulian('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
