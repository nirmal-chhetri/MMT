const test = require('node:test');
const assert = require('node:assert/strict');
const { computeChecksums, formatChecksums, MAX_INPUT_BYTES } = require('./core.js');

test('matches standard IEEE CRC32, Adler-32, and FNV-1a 32/64-bit test vectors', () => {
  const std = computeChecksums('123456789');
  assert.equal(std.crc32Hex, 'cbf43926');
  assert.equal(std.crc32Dec, 0xcbf43926);

  const wiki = computeChecksums('Wikipedia');
  assert.equal(wiki.adler32Hex, '11e60398');

  const empty = computeChecksums('');
  assert.equal(empty.crc32Hex, '00000000');
  assert.equal(empty.adler32Hex, '00000001');
  assert.equal(empty.fnv1a32Hex, '811c9dc5');
  assert.equal(empty.fnv1a64Hex, 'cbf29ce484222325');

  const foo = computeChecksums('foobar');
  assert.equal(foo.fnv1a32Hex, 'bf9cf968');
  assert.equal(foo.fnv1a64Hex, '85944171f73967e8');

  assert.equal(JSON.parse(formatChecksums('123456789', 'JSON')).crc32Hex, 'cbf43926');
});

test('handles UTF-8 multi-byte input and enforces 1,000,000 byte cap', () => {
  const emoji = computeChecksums('🔒');
  assert.equal(emoji.byteLength, 4);
  assert.throws(() => computeChecksums('a'.repeat(MAX_INPUT_BYTES + 1)), /1,000,000 byte limit/);
});
