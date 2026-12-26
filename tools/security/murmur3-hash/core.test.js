const test = require('node:test');
const assert = require('node:assert/strict');
const { murmur3_32, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical MurmurHash3_x86_32 test vectors', () => {
  assert.equal(murmur3_32('', 0).hex, '00000000');
  assert.equal(murmur3_32('hello', 0).hex, '248bfa47');
  assert.equal(murmur3_32('The quick brown fox jumps over the lazy dog', 0).hex, '2e4ff723');
  assert.throws(() => murmur3_32('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
