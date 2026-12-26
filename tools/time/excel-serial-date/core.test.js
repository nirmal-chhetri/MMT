const test = require('node:test');
const assert = require('node:assert/strict');
const { convertExcelSerial, MAX_INPUT_BYTES } = require('./core.js');
test('handles Excel 1900 Lotus leap-day offset, fractional time, and 1904 Mac epoch accurately', () => {
  assert.equal(convertExcelSerial('46023.5').isoUtc, '2026-01-01T12:00:00.000Z');
  assert.equal(convertExcelSerial('2026-01-01').serial, 46023);
  assert.equal(convertExcelSerial('1').dateOnly, '1900-01-01');
  assert.equal(convertExcelSerial('61').dateOnly, '1900-03-01');
  assert.match(convertExcelSerial('60').isoUtc, /Lotus 1-2-3/);
  assert.equal(convertExcelSerial('0', '1904 system (Mac)').dateOnly, '1904-01-01');
});
test('rejects pre-epoch dates and oversized input', () => {
  assert.throws(() => convertExcelSerial('1899-12-31'), /before the 1900-01-01/);
  assert.throws(() => convertExcelSerial('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
