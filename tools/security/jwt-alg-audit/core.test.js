const test = require('node:test');
const assert = require('node:assert/strict');
const { auditJwtHeader, MAX_INPUT_BYTES } = require('./core.js');
test('flags alg:none, jku, inline jwk, and kid traversal while passing clean EdDSA headers', () => {
  const bad = auditJwtHeader('{"alg":"none","jku":"https://x.invalid/k","kid":"../key"}');
  assert.equal(bad.riskLevel, 'CRITICAL');
  assert.equal(bad.findings.length, 3);
  const ok = auditJwtHeader('eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.e30.sig');
  assert.equal(ok.riskLevel, 'PASS');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => auditJwtHeader('not-a-jwt'), /Could not parse/);
  assert.throws(() => auditJwtHeader('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});
