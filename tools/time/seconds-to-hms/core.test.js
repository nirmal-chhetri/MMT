const test = require('node:test');
const assert = require('node:assert/strict');
const { secondsToHms, MAX_INPUT_BYTES } = require('./core.js');
test('converts seconds accurately into HH:MM:SS and days+clock with +0 norm', () => {
  const r = secondsToHms('93784');
  assert.equal(r.hhmmss, '26:03:04');
  assert.equal(r.daysClock, '1d 02:03:04');
  assert.equal(secondsToHms('-0').hhmmss, '00:00:00');
  assert.equal(secondsToHms('65.5').hhmmss, '00:01:05.5');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => secondsToHms('abc'), /numeric duration/);
  assert.throws(() => secondsToHms('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
