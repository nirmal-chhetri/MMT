const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeBlake2s, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto BLAKE2s-256 and RFC 7693 vectors across block boundaries', () => {
  for (const s of ['', 'abc', 'a'.repeat(63), 'a'.repeat(64), 'a'.repeat(65), 'a'.repeat(200), 'BLAKE2s 🚀']) {
    const r = computeBlake2s(s);
    assert.equal(r.blake2s256, crypto.createHash('blake2s256').update(s, 'utf8').digest('hex'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeBlake2s('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});
