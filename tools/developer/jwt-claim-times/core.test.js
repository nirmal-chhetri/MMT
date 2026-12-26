const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectJwtTimes, MAX_INPUT_BYTES } = require('./core.js');
test('decodes JWT claim times, evaluates active/expired/nbf status, and computes lifetime', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3NzAwMDAwMDAsIm5iZiI6MTc3MDAwMDAwMCwiZXhwIjoxNzcwMDAzNjAwfQ.sig';
  const active = inspectJwtTimes(jwt + '\nnow=1770001800');
  assert.equal(active.verified, false);
  assert.equal(active.lifetimeSeconds, 3600);
  assert.match(active.status, /^Active \(expires in 30m\)/);
  assert.match(inspectJwtTimes(jwt + '\nnow=1769999000').status, /^Not yet valid/);
  assert.match(inspectJwtTimes(jwt + '\nnow=1770005000').status, /^Expired/);
});
test('rejects malformed JWTs, non-numeric claims, and oversized input', () => {
  assert.throws(() => inspectJwtTimes('not.a.valid.jwt'), /3 dot-separated/);
  assert.throws(() => inspectJwtTimes('{"exp":"soon"}'), /finite Unix timestamp/);
  assert.throws(() => inspectJwtTimes('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});
