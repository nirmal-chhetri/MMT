const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateEntropy, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact Shannon entropy for uniform, constant, and hex strings', () => {
  assert.equal(estimateEntropy('AAAA').perChar.bitsPerSymbol, 0);
  assert.equal(estimateEntropy('ABAB').perChar.bitsPerSymbol, 1);
  assert.equal(estimateEntropy('0123456789abcdef').perChar.bitsPerSymbol, 4);
  assert.equal(estimateEntropy('0123456789abcdef').perChar.totalBits, 64);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => estimateEntropy(''), /Enter text/);
  assert.throws(() => estimateEntropy('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
