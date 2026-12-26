const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzePassword, run, MAX_INPUT_BYTES } = require('./core.js');
test('distinguishes weak common passwords from strong high-entropy passphrases and never echoes secret', () => {
  const weak = analyzePassword('password');
  assert.equal(weak.score, 0);
  assert.ok(weak.findings.length > 0);
  const strong = analyzePassword('k9#mP2$vL8!qR4@xW7^nZ3');
  assert.ok(strong.score >= 3);
  assert.ok(strong.effectiveEntropyBits > 90);
  assert.ok(!run('MySecretTestPass!99').includes('MySecretTestPass!99'));
});
test('rejects empty and oversized input', () => {
  assert.throws(() => analyzePassword(''), /Enter a candidate/);
  assert.throws(() => analyzePassword('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
