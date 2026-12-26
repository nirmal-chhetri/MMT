const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { verifyHmac, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto HMAC-SHA256 and performs constant-time verification', () => {
  const expected = crypto.createHmac('sha256', 'secret-k').update('payload-123').digest('hex');
  const ok = verifyHmac(`key=secret-k\nmessage=payload-123\nsignature=sha256=${expected}`);
  assert.equal(ok.hmacHex, expected);
  assert.equal(ok.verified, true);
  const bad = verifyHmac(`key=secret-k\nmessage=payload-123\nsignature=${'0'.repeat(64)}`);
  assert.equal(bad.verified, false);
});
test('rejects missing lines and oversized input', () => {
  assert.throws(() => verifyHmac('key=only'), /Provide key=/);
  assert.throws(() => verifyHmac('key=a\nmessage=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
});
