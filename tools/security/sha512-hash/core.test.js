const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSha512, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-384 and SHA-512 across empty, short, multi-block (>128B), and UTF-8 vectors', () => {
  const cases = ['', 'abc', 'hello world', 'B'.repeat(260), 'SHA-512 🚀 café'];
  for (const s of cases) {
    const r = computeSha512(s);
    assert.equal(r.sha384Hex, crypto.createHash('sha384').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha512Hex, crypto.createHash('sha512').update(s, 'utf8').digest('hex'));
    assert.equal(r.sha512Base64, crypto.createHash('sha512').update(s, 'utf8').digest('base64'));
  }
});
test('rejects oversized input', () => {
  assert.throws(() => computeSha512('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});
