const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUtf8Bytes, MAX_INPUT_BYTES } = require('./core.js');
test('inspects 1-, 2-, 3-, and 4-byte UTF-8 sequences accurately', () => {
  const r = inspectUtf8Bytes('Aé€🚀');
  assert.equal(r.codePoints, 4);
  assert.equal(r.utf16Units, 5);
  assert.equal(r.utf8Bytes, 10);
  assert.deepEqual(r.chars.map(c => c.byteCount), [1, 2, 3, 4]);
  assert.equal(r.chars[3].hex, 'F0 9F 9A 80');
});
test('rejects empty and oversized input', () => {
  assert.throws(() => inspectUtf8Bytes(''), /Enter text/);
  assert.throws(() => inspectUtf8Bytes('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});
