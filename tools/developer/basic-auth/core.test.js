const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeBasicAuth, decodeBasicAuth, transformBasicAuth, MAX_INPUT_BYTES } = require('./core.js');

test('matches RFC 7617 Basic Auth encoding/decoding with UTF-8 and colons in password', () => {
  assert.equal(encodeBasicAuth('Aladdin:open sesame'), 'Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==');
  const dec = decodeBasicAuth('Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==');
  assert.equal(dec.username, 'Aladdin');
  assert.equal(dec.password, 'open sesame');

  // Password containing colons and UTF-8 emoji
  const hdr = encodeBasicAuth('ada:p@ss:🔑:123');
  const back = decodeBasicAuth(hdr);
  assert.equal(back.username, 'ada');
  assert.equal(back.password, 'p@ss:🔑:123');
  assert.match(transformBasicAuth(hdr, 'Decode'), /Username\s+: ada/);
});

test('rejects CRLF header injection, missing colon, invalid Base64, and oversized input', () => {
  assert.throws(() => encodeBasicAuth('user:pass\r\nX-Evil: 1'), /CR\/LF/);
  assert.throws(() => encodeBasicAuth('nocolon'), /separated by a colon/);
  assert.throws(() => decodeBasicAuth('Basic !!!'), /Invalid Base64/);
  assert.throws(() => decodeBasicAuth('Basic ' + Buffer.from('nocolon').toString('base64')), /missing the ":"/);
  assert.throws(() => encodeBasicAuth('a:'.padEnd(MAX_INPUT_BYTES + 1, 'x')), /16,384 byte limit/);
});
