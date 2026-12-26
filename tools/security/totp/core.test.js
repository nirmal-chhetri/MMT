const test = require('node:test');
const assert = require('node:assert/strict');
const { generateTotp, decodeBase32, MAX_INPUT_BYTES } = require('./core.js');

// RFC 6238 Appendix B test secrets in Base32
const RFC_SHA1_B32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
const RFC_SHA256_B32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA===='; // 32 bytes

test('matches official RFC 6238 Appendix B SHA-1 and SHA-256 test vectors', () => {
  const sha1Vectors = [
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130']
  ];
  for (const [sec, expected] of sha1Vectors) {
    const res = generateTotp(RFC_SHA1_B32, { algorithm: 'SHA-1', digits: 8, period: 30, timestampMs: sec * 1000 });
    assert.equal(res.code, expected);
  }

  const sha256Vectors = [
    [59, '46119246'],
    [1111111109, '68084774'],
    [1234567890, '91819424'],
    [2000000000, '90698825']
  ];
  for (const [sec, expected] of sha256Vectors) {
    const res = generateTotp(RFC_SHA256_B32, { algorithm: 'SHA-256', digits: 8, period: 30, timestampMs: sec * 1000 });
    assert.equal(res.code, expected);
  }

  // Tolerates spaces/hyphens/lowercase and produces 6-digit codes + remaining seconds (1700000005 % 30 === 25 -> 5s left)
  const six = generateTotp('jbsw y3dp-ehpk 3pxp', { timestampMs: 1700000005000 });
  assert.match(six.code, /^\d{6}$/);
  assert.equal(six.remainingSeconds, 5);
});

test('rejects invalid Base32 characters, bad options, and oversized secrets', () => {
  assert.throws(() => decodeBase32(''), /Base32 secret/);
  assert.throws(() => decodeBase32('INVALID189'), /Invalid Base32/);
  assert.throws(() => generateTotp(RFC_SHA1_B32, { algorithm: 'MD5' }), /SHA-1 or SHA-256/);
  assert.throws(() => generateTotp(RFC_SHA1_B32, { digits: 7 }), /6 or 8/);
  assert.throws(() => generateTotp(RFC_SHA1_B32, { period: 5 }), /between 10 and 120/);
  assert.throws(() => decodeBase32('A'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
