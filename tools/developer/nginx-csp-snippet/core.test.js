const test = require('node:test');
const assert = require('node:assert/strict');
const { buildNginxHeaders, MAX_INPUT_BYTES } = require('./core.js');
test('builds strict Nginx security headers and rejects header injection characters', () => {
  const strict = buildNginxHeaders('', 'Strict Zero-Network');
  assert.match(strict, /connect-src 'none'/);
  assert.match(strict, /X-Content-Type-Options "nosniff" always;/);
  const custom = buildNginxHeaders('https://api.example.invalid', 'Self + Allowed Origins');
  assert.match(custom, /connect-src 'self' https:\/\/api\.example\.invalid/);
});
test('rejects unsafe CSP sources (CRLF/quotes/http) and oversized input', () => {
  assert.throws(() => buildNginxHeaders('http://insecure.invalid'), /Invalid CSP source/);
  assert.throws(() => buildNginxHeaders('https://a.test";bad'), /Invalid CSP source/);
  assert.throws(() => buildNginxHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});
