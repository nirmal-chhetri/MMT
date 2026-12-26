const test = require('node:test');
const assert = require('node:assert/strict');
const { asciiToHex, MAX_INPUT_BYTES } = require('./core.js');
test('formats ASCII and UTF-8 bytes in all hex styles', () => {
  assert.equal(asciiToHex('MMT', 'Spaced'), '4d 4d 54');
  assert.equal(asciiToHex('MMT', 'Compact'), '4d4d54');
  assert.equal(asciiToHex('Hi', '0x prefixed'), '0x48 0x69');
  assert.equal(asciiToHex('Hi', '\\x escaped'), '\\x48\\x69');
  assert.equal(asciiToHex('é', 'Spaced'), 'c3 a9');
});
test('rejects oversized input', () => {
  assert.throws(() => asciiToHex('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
