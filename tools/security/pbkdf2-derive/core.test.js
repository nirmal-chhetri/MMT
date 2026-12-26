const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { pbkdf2Sha256, MAX_ITERATIONS, MAX_KEY_LEN } = require('./core.js');
const toHex = u8 => Buffer.from(u8).toString('hex');
test('matches Node crypto.pbkdf2Sync for RFC 6070 vectors, multi-block keys, and >64-byte passwords', () => {
  const vectors = [
    ['password', 'salt', 1, 32],
    ['password', 'salt', 2, 32],
    ['password', 'salt', 4096, 40],
    ['p'.repeat(80), 'salt-utf8-🔐', 100, 64]
  ];
  for (const [pw, salt, iter, len] of vectors) {
    const expected = crypto.pbkdf2Sync(pw, salt, iter, len, 'sha256').toString('hex');
    assert.equal(toHex(pbkdf2Sha256(pw, salt, iter, len)), expected);
  }
});
test('enforces iteration and key length bounds', () => {
  assert.throws(() => pbkdf2Sha256('pw', 'salt', 0, 32), /between 1 and/);
  assert.throws(() => pbkdf2Sha256('pw', 'salt', MAX_ITERATIONS + 1, 32), /between 1 and/);
  assert.throws(() => pbkdf2Sha256('pw', 'salt', 10, MAX_KEY_LEN + 1), /between 1 and/);
});
