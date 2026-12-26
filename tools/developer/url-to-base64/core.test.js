const test = require('node:test');
const assert = require('node:assert/strict');
const { urlToBase64, base64ToUrl, MAX_INPUT_BYTES } = require('./core.js');
test('round-trips UTF-8 percent-encoded strings and Base64', () => {
  const b = urlToBase64('caf%C3%A9%20%2B%20tea');
  assert.equal(base64ToUrl(b), 'caf%C3%A9%20%2B%20tea');
  assert.doesNotMatch(urlToBase64('a%2Fb%2Bc', true), /[+/=]/);
});
test('rejects malformed percent escapes and oversized input', () => {
  assert.throws(() => urlToBase64('%ZZ'), /Malformed percent-encoding/);
  assert.throws(() => urlToBase64('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
