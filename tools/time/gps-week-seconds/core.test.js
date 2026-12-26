const test = require('node:test');
const assert = require('node:assert/strict');
const { convertGpsTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts GPS week & TOW accurately at epoch and modern dates', () => {
  const ep = convertGpsTime('1980-01-06T00:00:00Z', 0);
  assert.equal(ep.gpsWeek, 0);
  assert.equal(ep.towSeconds, 0);
  const back = convertGpsTime('2399, 345618, 18');
  assert.equal(back.isoUtc, '2026-01-01T00:00:00.000Z');
  assert.equal(convertGpsTime('2026-01-01T00:00:00Z', 18).gpsWeek, 2399);
});
test('rejects pre-1980 dates, invalid TOW, and oversized input', () => {
  assert.throws(() => convertGpsTime('1975-01-01'), /before GPS epoch/);
  assert.throws(() => convertGpsTime('2400, 604800'), /TOW must be/);
  assert.throws(() => convertGpsTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
