const test = require('node:test');
const assert = require('node:assert/strict');
const { auditCsp, MAX_INPUT_BYTES } = require('./core.js');
test('grades strict zero-network CSP as A+ and flags unsafe-inline/unsafe-eval', () => {
  const strict = auditCsp("default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'");
  assert.equal(strict.grade, 'A+');
  assert.equal(strict.score, 100);
  const weak = auditCsp("script-src * 'unsafe-inline' 'unsafe-eval'");
  assert.equal(weak.grade, 'F');
  assert.ok(weak.findings.length >= 4);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => auditCsp(''), /Paste a Content-Security-Policy/);
  assert.throws(() => auditCsp('a'.repeat(MAX_INPUT_BYTES + 1)), /16,384 byte limit/);
});
