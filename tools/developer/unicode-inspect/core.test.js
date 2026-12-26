const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUnicode, MAX_INPUT_BYTES } = require('./core.js');
test('inspects ASCII, BMP, and astral surrogate-pair emoji code points accurately', () => {
  const res = inspectUnicode('A🚀');
  assert.equal(res.length, 2);
  assert.equal(res[0].hex, 'U+0041');
  assert.equal(res[0].utf8, '41');
  assert.equal(res[1].hex, 'U+1F680');
  assert.equal(res[1].utf8, 'F0 9F 9A 80');
  assert.equal(res[1].utf16, '0xD83D 0xDE80');
  assert.equal(res[1].surrogatePair, true);
});
test('rejects empty and oversized inputs', () => {
  assert.throws(() => inspectUnicode(''), /Enter text/);
  assert.throws(() => inspectUnicode('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});
