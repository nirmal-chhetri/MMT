const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { computeHmac, hmacSha256Bytes, MAX_INPUT_BYTES, MAX_KEY_BYTES } = require('./core.js');

test('pure-JS RFC 2104 HMAC-SHA256 matches Node crypto across RFC 4231 vectors, long keys, empty keys, and UTF-8', async () => {
  const cases = [
    ['key', 'The quick brown fox jumps over the lazy dog'],
    ['', ''],
    ['', 'message-with-empty-key'],
    ['k'.repeat(64), 'exact-block-key'],
    ['k'.repeat(131), 'long-key-hashed-per-rfc2104'],
    ['secret-🔑', 'Hello 🌍 MMT!']
  ];

  for (const [key, msg] of cases) {
    const expectedHex = crypto.createHmac('sha256', key).update(msg, 'utf8').digest('hex');
    const expectedB64 = crypto.createHmac('sha256', key).update(msg, 'utf8').digest('base64');

    const pure = await computeHmac(msg, key, { algorithm: 'SHA-256', subtle: null });
    assert.equal(pure.webCryptoAvailable, false);
    assert.equal(pure.hex, expectedHex);
    assert.equal(pure.base64, expectedB64);

    const web = await computeHmac(msg, key, { algorithm: 'SHA-256' });
    assert.equal(web.webCryptoAvailable, true);
    assert.equal(web.hex, expectedHex);
    assert.equal(web.base64, expectedB64);
  }

  // RFC 4231 Test Case 2 (Jefe)
  const rfc2 = await computeHmac('what do ya want for nothing?', 'Jefe', { subtle: null, uppercase: true });
  assert.equal(rfc2.hex, '5BDCC146BF60754E6A042426089575C75A003F089D2739839DEC58B964EC3843');
  assert.equal(hmacSha256Bytes(new Uint8Array(0), new Uint8Array(0)).length, 32);
});

test('computes HMAC-SHA384 and HMAC-SHA512 via WebCrypto and enforces fallback and byte limits', async () => {
  for (const alg of ['SHA-384', 'SHA-512']) {
    const nodeAlg = alg.toLowerCase().replace('-', '');
    const expected = crypto.createHmac(nodeAlg, 'demo-key').update('payload').digest('hex');
    const res = await computeHmac('payload', 'demo-key', { algorithm: alg });
    assert.equal(res.hex, expected);
  }

  await assert.rejects(() => computeHmac('hi', 'k', { algorithm: 'SHA-512', subtle: null }), /requires WebCrypto/);
  await assert.rejects(() => computeHmac('hi', 'k', { algorithm: 'MD5' }), /SHA-256, SHA-384, or SHA-512/);
  await assert.rejects(() => computeHmac('a'.repeat(MAX_INPUT_BYTES + 1), 'k'), /1,000,000 byte limit/);
  await assert.rejects(() => computeHmac('hi', 'k'.repeat(MAX_KEY_BYTES + 1)), /65,536 byte limit/);
});
