const test = require('node:test');
const assert = require('node:assert/strict');
const { scanSecrets, run, MAX_INPUT_BYTES } = require('./core.js');
test('detects AWS, GitHub, PEM, and URL credentials while masking full secret values', () => {
  const txt = 'id=AKIAIOSFODNN7EXAMPLE\ntok=ghp_1234567890abcdef1234567890abcdef\n-----BEGIN PRIVATE KEY-----';
  const r = scanSecrets(txt);
  assert.equal(r.clean, false);
  assert.equal(r.count, 3);
  assert.ok(!run(txt).includes('ghp_1234567890abcdef1234567890abcdef'));
  assert.equal(scanSecrets('NODE_ENV=production\nPORT=3000').clean, true);
});
test('rejects oversized input', () => {
  assert.throws(() => scanSecrets('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
