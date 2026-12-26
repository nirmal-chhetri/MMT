const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIssn, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 3297 ISSN check digits including X', () => {
  assert.equal(validateIssn('0317-8471').valid, true);
  assert.equal(validateIssn('2434-561X').valid, true);
  assert.equal(validateIssn('0317-8472').valid, false);
});
test('rejects invalid formats and oversized input', () => {
  assert.throws(() => validateIssn('1234'), /7 digits/);
  assert.throws(() => validateIssn('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
