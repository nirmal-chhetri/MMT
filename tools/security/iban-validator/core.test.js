const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIban, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISO 13616 IBAN test vectors and detects wrong country lengths or bad checksums', () => {
  assert.equal(validateIban('DE89 3704 0044 0532 0130 00').valid, true);
  assert.equal(validateIban('GB82 WEST 1234 5698 7654 32').valid, true);
  assert.equal(validateIban('DE89 3704 0044 0532 0130 01').valid, false);
  assert.equal(validateIban('DE89 3704 0044 0532 0130').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIban('A'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
