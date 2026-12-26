const test = require('node:test');
const assert = require('node:assert/strict');
const nodeCrypto = require('node:crypto');
const { sha256, computeDigests, MAX_INPUT_BYTES } = require('./core.js');

test('pure-JS SHA-256 matches FIPS 180-4 test vectors and Node crypto', () => {
  assert.equal(sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(
    sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );

  const utf8Sample = 'MMT local hash 🎨 — café';
  const expected = nodeCrypto.createHash('sha256').update(utf8Sample, 'utf8').digest('hex');
  assert.equal(sha256(utf8Sample), expected);
  assert.equal(sha256(utf8Sample, true), expected.toUpperCase());
});

test('falls back cleanly to pure-JS SHA-256 when subtle is unavailable', async () => {
  const fallback = await computeDigests('abc', { subtle: null });
  assert.equal(fallback.webCryptoAvailable, false);
  assert.deepEqual(fallback.digests, {
    'SHA-256': 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  });

  const full = await computeDigests('abc');
  assert.equal(full.webCryptoAvailable, true);
  assert.equal(full.digests['SHA-1'], 'a9993e364706816aba3e25717850c26c9cd0d89d');
  assert.equal(full.digests['SHA-512'].length, 128);
});

test('enforces 1,000,000 byte limit', async () => {
  const huge = 'a'.repeat(MAX_INPUT_BYTES + 1);
  assert.throws(() => sha256(huge), /1,000,000 byte limit/);
  await assert.rejects(() => computeDigests(huge), /1,000,000 byte limit/);
});
