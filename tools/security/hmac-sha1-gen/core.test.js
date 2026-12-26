const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeHmacSha1, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto HMAC-SHA1 across standard and >64-byte keys', () => {
  for (const [k, m] of [['key','The quick brown fox jumps over the lazy dog'], ['k'.repeat(80), 'hello 🌍'], ['', '']]) {
    const r = computeHmacSha1(`key=${k}\nmessage=${m}`);
    assert.equal(r.hex, crypto.createHmac('sha1', k).update(m, 'utf8').digest('hex'));
    assert.equal(r.base64, crypto.createHmac('sha1', k).update(m, 'utf8').digest('base64'));
  }
  assert.throws(() => computeHmacSha1('key=a\nmessage=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});
