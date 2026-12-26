const test = require('node:test');
const assert = require('node:assert/strict');
const { convertDecimalHours, MAX_INPUT_BYTES } = require('./core.js');
test('converts decimal hours and HH:MM:SS losslessly with +0 normalization', () => {
  const a = convertDecimalHours('7.75');
  assert.equal(a.hhmmss, '07:45:00');
  assert.equal(a.totalMinutes, 465);
  const b = convertDecimalHours('07:45:00');
  assert.equal(b.decimalHours, 7.75);
  assert.equal(convertDecimalHours('-0').hhmmss, '00:00:00');
  assert.equal(Object.is(convertDecimalHours('-0').decimalHours, 0), true);
  assert.equal(convertDecimalHours('-1.5').hhmmss, '-01:30:00');
});
test('rejects malformed input and oversized strings', () => {
  assert.throws(() => convertDecimalHours('7:75'), /valid decimal/);
  assert.throws(() => convertDecimalHours('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
