const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCurl, curlToFetch, MAX_INPUT_BYTES } = require('./core.js');
test('parses curl flags (-X, -H, -d, -u) into JS code and structured JSON', () => {
  const cmd = 'curl -X POST https://api.example.invalid/v1 -H "Accept: application/json" -u user:pass -d \'{"ok":true}\'';
  const req = parseCurl(cmd);
  assert.equal(req.method, 'POST');
  assert.equal(req.url, 'https://api.example.invalid/v1');
  assert.equal(req.headers.Accept, 'application/json');
  assert.equal(req.headers.Authorization, 'Basic dXNlcjpwYXNz');
  assert.equal(req.body, '{"ok":true}');
  assert.match(curlToFetch(cmd), /await fetch\("https:\/\/api\.example\.invalid\/v1"/);
});
test('rejects non-curl commands, unterminated quotes, missing URL, and oversized input', () => {
  assert.throws(() => parseCurl('wget https://example.invalid'), /start with "curl"/);
  assert.throws(() => parseCurl('curl "unclosed'), /Unterminated quote/);
  assert.throws(() => parseCurl('curl -X GET'), /No target URL/);
  assert.throws(() => parseCurl('curl ' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});
