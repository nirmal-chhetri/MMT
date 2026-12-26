const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSha3Keccak, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA3-256 and Ethereum Keccak-256 vectors across block boundaries', () => {
  for (const s of ['', 'abc', 'x'.repeat(135), 'x'.repeat(136), 'x'.repeat(137), 'MMT 🔐 日本語']) {
    const r = computeSha3Keccak(s);
    assert.equal(r.sha3_256, crypto.createHash('sha3-256').update(s, 'utf8').digest('hex'));
  }
  assert.equal(computeSha3Keccak('').keccak_256, 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
  assert.equal(computeSha3Keccak('abc').keccak_256, '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
});
test('rejects oversized input', () => {
  assert.throws(() => computeSha3Keccak('a'.repeat(MAX_INPUT_BYTES + 1)), /250,000 byte limit/);
});
