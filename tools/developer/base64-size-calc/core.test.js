const test = require('node:test');
const assert = require('node:assert/strict');
const { calcBase64Size, MAX_INPUT_BYTES } = require('./core.js');
test('calculates exact Base64 padded, unpadded, and overhead byte counts', () => {
  assert.equal(calcBase64Size('1').base64PaddedBytes, 4);
  assert.equal(calcBase64Size('1').padChars, 2);
  assert.equal(calcBase64Size('3').base64PaddedBytes, 4);
  assert.equal(calcBase64Size('100 KB').base64PaddedBytes, 133336);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => calcBase64Size('abc'), /Enter raw size/);
  assert.throws(() => calcBase64Size('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
