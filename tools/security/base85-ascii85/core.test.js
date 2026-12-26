const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeAscii85, decodeAscii85, MAX_INPUT_BYTES } = require('./core.js');
test('matches Adobe Ascii85 vector, z-zero compression, and UTF-8 round-trip', () => {
  assert.equal(encodeAscii85('Man '), '<~9jqo^~>');
  assert.equal(encodeAscii85('\0\0\0\0'), '<~z~>');
  assert.equal(decodeAscii85('<~9jqo^~>'), 'Man ');
  assert.equal(decodeAscii85(encodeAscii85('Hello 🚀!')), 'Hello 🚀!');
  assert.throws(() => decodeAscii85('<~zzzzz~'.slice(0, -1)), /Invalid Ascii85/);
  assert.throws(() => encodeAscii85('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
