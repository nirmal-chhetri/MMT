const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeSri, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto Base64 digests for W3C SRI sha256, sha384, and sha512', () => {
  for (const s of ['', 'alert("hello");', '/* css */ body{color:#111}\n'.repeat(20)]) {
    const r = computeSri(s);
    assert.equal(r.sha256, 'sha256-' + crypto.createHash('sha256').update(s, 'utf8').digest('base64'));
    assert.equal(r.sha384, 'sha384-' + crypto.createHash('sha384').update(s, 'utf8').digest('base64'));
    assert.equal(r.sha512, 'sha512-' + crypto.createHash('sha512').update(s, 'utf8').digest('base64'));
  }
});
test('rejects oversized asset input', () => {
  assert.throws(() => computeSri('x'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);
});
