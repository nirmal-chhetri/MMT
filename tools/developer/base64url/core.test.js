const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeBase64Url, decodeBase64Url, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes URL-safe Base64URL without + / = and preserves UTF-8', () => {
  const s = 'subjects?_d=1+2/3 🌍';
  const e = encodeBase64Url(s);
  assert.doesNotMatch(e, /[+/=]/);
  assert.equal(decodeBase64Url(e), s);
  assert.equal(encodeBase64Url(''), '');
  assert.equal(decodeBase64Url(''), '');
});
test('rejects standard Base64 +/ chars, invalid UTF-8, and oversized input', () => {
  assert.throws(() => decodeBase64Url('ab+cd/ef'), /Invalid Base64URL/);
  assert.throws(() => decodeBase64Url('_w'), /valid Base64URL/);
  assert.throws(() => encodeBase64Url('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
