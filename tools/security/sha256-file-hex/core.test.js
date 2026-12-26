const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { hashSha256, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-256 for both UTF-8 text and raw hex bytes', () => {
  const exp = crypto.createHash('sha256').update('abc').digest('hex');
  assert.equal(hashSha256('abc').sha256, exp);
  assert.equal(hashSha256('61 62 63', 'Raw hex bytes').sha256, exp);
  assert.equal(hashSha256(`abc\nexpected=${exp}`).matched, true);
  assert.throws(() => hashSha256('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
