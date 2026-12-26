const test = require('node:test');
const assert = require('node:assert/strict');
const { validateVin, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 3779 VIN check digits including X and extracts WMI/VDS/VIS', () => {
  const r = validateVin('1M8GDM9AXKP042788');
  assert.equal(r.validCheckDigit, true);
  assert.equal(r.expectedCheckDigit, 'X');
  assert.equal(r.wmi, '1M8');
  assert.equal(validateVin('11111111111111111').validCheckDigit, true);
  assert.equal(validateVin('1M8GDM9A0KP042788').validCheckDigit, false);
});
test('rejects forbidden I/O/Q letters, wrong length, and oversized input', () => {
  assert.throws(() => validateVin('1M8GDM9AIKP042788'), /I, O, or Q/);
  assert.throws(() => validateVin('SHORT'), /17 characters/);
  assert.throws(() => validateVin('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
