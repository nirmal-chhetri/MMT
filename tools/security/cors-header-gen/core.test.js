const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCorsHeaders, MAX_INPUT_BYTES } = require('./core.js');
test('emits valid CORS headers with Vary: Origin and blocks wildcard+credentials bug', () => {
  const ok = buildCorsHeaders('origin=https://app.example.invalid\ncredentials=true');
  assert.match(ok, /Vary: Origin/);
  assert.match(ok, /Access-Control-Allow-Credentials: true/);
  assert.throws(() => buildCorsHeaders('origin=*\ncredentials=true'), /cannot be combined/);
});
test('rejects invalid origins and oversized input', () => {
  assert.throws(() => buildCorsHeaders('origin=https://a.invalid/path'), /without path/);
  assert.throws(() => buildCorsHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
