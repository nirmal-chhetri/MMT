const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSecurityTxt, MAX_INPUT_BYTES } = require('./core.js');
test('generates RFC 9116 compliant security.txt output', () => {
  const out = buildSecurityTxt('contact=mailto:sec@example.invalid\nexpires=2027-01-01T00:00:00Z\npolicy=https://example.invalid/sec');
  assert.match(out, /^Contact: mailto:sec@example\.invalid/);
  assert.match(out, /Expires: 2027-01-01T00:00:00Z/);
  assert.match(out, /Policy: https:\/\/example\.invalid\/sec/);
});
test('rejects http:// contacts, bad expires timestamps, and oversized input', () => {
  assert.throws(() => buildSecurityTxt('contact=http://insecure.invalid'), /mailto: .*https:\/\//);
  assert.throws(() => buildSecurityTxt('contact=mailto:a@b.invalid\nexpires=tomorrow'), /ISO-8601/);
  assert.throws(() => buildSecurityTxt('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});
