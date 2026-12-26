const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOtpUri, buildOtpUri, run, MAX_INPUT_BYTES } = require('./core.js');
test('parses TOTP/HOTP URIs, masks secrets by default, and builds valid URIs', () => {
  const uri = 'otpauth://totp/Acme:demo@example.invalid?secret=JBSWY3DPEHPK3PXP&issuer=Acme&digits=6&period=30';
  const r = parseOtpUri(uri);
  assert.equal(r.type, 'totp');
  assert.equal(r.issuer, 'Acme');
  assert.equal(r.account, 'demo@example.invalid');
  assert.equal(r.digits, 6);
  assert.ok(!run(uri, 'Inspect (masked secret)').includes('JBSWY3DPEHPK3PXP'));
  const built = buildOtpUri('type=hotp\nissuer=Demo\naccount=bob\nsecret=JBSWY3DPEHPK3PXP\ncounter=7');
  assert.equal(parseOtpUri(built).counter, 7);
});
test('rejects invalid schemes, bad Base32 secrets, and oversized input', () => {
  assert.throws(() => parseOtpUri('https://example.invalid'), /otpauth:\/\//);
  assert.throws(() => parseOtpUri('otpauth://totp/a:b?secret=INVALID0189'), /Base32 "secret"/);
  assert.throws(() => parseOtpUri('otpauth://totp/a:b?secret=' + 'A'.repeat(MAX_INPUT_BYTES)), /2,048 byte limit/);
});
