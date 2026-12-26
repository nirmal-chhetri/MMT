const test = require('node:test');
const assert = require('node:assert/strict');
const { validateLuhn, luhnCheckDigit, MAX_INPUT_BYTES } = require('./core.js');
test('validates Luhn numbers and computes exact mod-10 check digits', () => {
  assert.equal(validateLuhn('79927398713').valid, true);
  assert.equal(validateLuhn('79927398714').valid, false);
  assert.equal(luhnCheckDigit('7992739871'), 3);
  assert.equal(validateLuhn('490154203237518').valid, true);
});
test('rejects non-numeric and oversized input', () => {
  assert.throws(() => validateLuhn('abc123'), /2–32 decimal digits/);
  assert.throws(() => validateLuhn('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
