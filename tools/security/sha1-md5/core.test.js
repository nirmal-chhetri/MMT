const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeLegacyHashes, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto MD5 and SHA-1 across empty, ASCII, multi-block, and UTF-8 emoji vectors', () => {
  const cases = ['', 'abc', 'The quick brown fox jumps over the lazy dog', 'A'.repeat(200), 'MMT local 🔐 日本語'];
  for (const s of cases) {
    const r = computeLegacyHashes(s);
    assert.equal(r.md5, crypto.createHash('md5').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha1, crypto.createHash('sha1').update(s, 'utf8').digest('hex'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeLegacyHashes('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});
