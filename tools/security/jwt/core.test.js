const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeJwt, VERIFICATION_NOTICE, MAX_INPUT_BYTES } = require('./core.js');

function b64u(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

test('decodes header, payload, UTF-8 claims, and expiry status without verifying signatures', () => {
  const token = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: '42', name: 'Ada 🎨', iat: 1700000000, exp: 1800000000 })}.synthetic-sig`;
  const active = decodeJwt('Bearer ' + token, 1750000000 * 1000);
  assert.equal(active.verified, false);
  assert.equal(active.verificationNotice, VERIFICATION_NOTICE);
  assert.equal(active.header.alg, 'HS256');
  assert.equal(active.payload.name, 'Ada 🎨');
  assert.equal(active.claims.Status, 'Not expired (unverified)');

  const expired = decodeJwt(token, 1900000000 * 1000);
  assert.equal(expired.claims.Status, 'Expired');
});

test('rejects malformed segments, non-JSON payloads, and oversized tokens', () => {
  assert.throws(() => decodeJwt('only.two'), /3 dot-separated segments/);
  assert.throws(() => decodeJwt('!!!.e30.sig'), /invalid Base64URL/);
  assert.throws(() => decodeJwt(`${b64u({ alg: 'none' })}.${b64u([1, 2, 3])}.`), /must be a JSON object/);
  assert.throws(() => decodeJwt('a'.repeat(MAX_INPUT_BYTES + 1)), /65,536 byte limit/);
});

test('regression: validates signature Base64URL, reports future nbf, and flags out-of-range exp', () => {
  assert.throws(
    () => decodeJwt(`${b64u({ alg: 'HS256' })}.${b64u({ sub: '1' })}.NOT VALID BASE64!!!`),
    /signature contains invalid Base64URL/
  );

  const futureNbf = decodeJwt(
    `${b64u({ alg: 'HS256' })}.${b64u({ sub: '1', nbf: 4000000000 })}.sig`,
    1750000000 * 1000
  );
  assert.equal(futureNbf.claims.Status, 'Not yet valid (unverified)');

  const hugeExp = decodeJwt(`${b64u({ alg: 'HS256' })}.${b64u({ exp: 1e20 })}.sig`);
  assert.equal(hugeExp.claims['Expires (exp)'], '—');
  assert.equal(hugeExp.claims.Status, 'Invalid exp timestamp');
});
