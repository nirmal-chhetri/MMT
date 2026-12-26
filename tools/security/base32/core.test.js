const test = require('node:test');
const assert = require('node:assert/strict');
const {
  encodeBase32,
  decodeBase32,
  encodeBase58,
  decodeBase58,
  MAX_INPUT_BYTES,
  MAX_BASE58_BYTES
} = require('./core.js');

test('matches RFC 4648 Base32 vectors and round-trips UTF-8 emoji', () => {
  const vectors = [
    ['', ''],
    ['f', 'MY======'],
    ['fo', 'MZXQ===='],
    ['foo', 'MZXW6==='],
    ['foob', 'MZXW6YQ='],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI======']
  ];
  for (const [plain, enc] of vectors) {
    assert.equal(encodeBase32(plain), enc);
    assert.equal(decodeBase32(enc), plain);
  }
  assert.equal(decodeBase32(encodeBase32('Tokyo 東京 🔐')), 'Tokyo 東京 🔐');
});

test('matches Bitcoin Base58 encoding, preserves leading NUL bytes, and round-trips UTF-8', () => {
  assert.equal(encodeBase58('Hello World!'), '2NEpo7TZRRrLZSi2U');
  assert.equal(decodeBase58('2NEpo7TZRRrLZSi2U'), 'Hello World!');
  assert.equal(encodeBase58('\0\0abc'), '11ZiCa');
  assert.equal(decodeBase58('11ZiCa'), '\0\0abc');
  assert.equal(decodeBase58(encodeBase58('MMT 🌍')), 'MMT 🌍');
});

test('rejects invalid alphabets, invalid UTF-8 bytes, and oversized input', () => {
  assert.throws(() => decodeBase32('INVALID189'), /Invalid Base32/);
  assert.throws(() => decodeBase32('77======'), /padding bits/);
  assert.throws(() => decodeBase32('74======'), /valid UTF-8/);
  assert.throws(() => decodeBase58('0OIl'), /Invalid Base58/);
  assert.throws(() => encodeBase32('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => encodeBase58('a'.repeat(MAX_BASE58_BYTES + 1)), /16,384 byte limit/);
});
