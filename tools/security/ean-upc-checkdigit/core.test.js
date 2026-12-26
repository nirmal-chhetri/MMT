const test = require('node:test');
const assert = require('node:assert/strict');
const { processGtin, gs1CheckDigit, MAX_INPUT_BYTES } = require('./core.js');
test('validates and calculates GS1 check digits for EAN-13, UPC-A, EAN-8, and GTIN-14', () => {
  assert.equal(processGtin('4006381333931').valid, true);
  assert.equal(processGtin('036000291452').valid, true);
  assert.equal(processGtin('96385074').valid, true);
  assert.equal(gs1CheckDigit('400638133393'), '1');
  assert.equal(processGtin('4006381333939').valid, false);
});
test('rejects invalid digit lengths and oversized input', () => {
  assert.throws(() => processGtin('12345'), /8-, 12-, 13-, or 14-digit/);
  assert.throws(() => processGtin('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
