const test = require('node:test');
const assert = require('node:assert/strict');
const { xxhash32, MAX_INPUT_BYTES } = require('./core.js');
test('matches reference xxHash32 vectors for empty, short, and multi-stripe (>16B) inputs', () => {
  assert.equal(xxhash32('', 0).hex, '02cc5d05');
  assert.equal(xxhash32('abc', 0).hex, '32d153ff');
  assert.equal(xxhash32('Nobody inspects the spammish repetition', 0).hex, 'e2293b2f');
  assert.throws(() => xxhash32('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
