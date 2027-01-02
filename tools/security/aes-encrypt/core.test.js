const test = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const core = require('./core.js');

test('packEnvelope and unpackEnvelope round-trip and enforce lengths', () => {
  const salt = new Uint8Array(16).fill(1);
  const iv = new Uint8Array(12).fill(2);
  const ct = new Uint8Array([3, 4, 5, 6]);
  const packed = core.packEnvelope(salt, iv, ct);
  assert.ok(packed.startsWith('MMT1:'));
  const unpacked = core.unpackEnvelope(packed);
  assert.deepEqual(unpacked.salt, salt);
  assert.deepEqual(unpacked.iv, iv);
  assert.deepEqual(unpacked.ciphertext, ct);

  assert.throws(() => core.unpackEnvelope('BAD:abc:def:ghi'), /MMT1:/);
  assert.throws(() => core.packEnvelope(new Uint8Array(8), iv, ct), /16 bytes/);
  assert.throws(() => core.packEnvelope(salt, new Uint8Array(8), ct), /12 bytes/);
});

test('encryptText and decryptText round-trip with Web Crypto and reject wrong passphrase', async () => {
  if (!globalThis.crypto) globalThis.crypto = webcrypto;
  const env = await core.encryptText('secret-sample-message', 'test-passphrase-123', webcrypto.subtle);
  assert.ok(env.startsWith('MMT1:'));
  const dec = await core.decryptText(env, 'test-passphrase-123', webcrypto.subtle);
  assert.equal(dec, 'secret-sample-message');
  await assert.rejects(() => core.decryptText(env, 'wrong-passphrase', webcrypto.subtle), /Decryption failed/);
});
