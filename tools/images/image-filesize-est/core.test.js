const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateImageSize, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact uncompressed RGB/RGBA bitmap sizes, megapixels, and compressed estimates', () => {
  const hd = estimateImageSize('1920x1080');
  assert.equal(hd.pixels, 2073600);
  assert.equal(hd.aspectRatio, '16:9');
  assert.equal(hd.rawRgbaBytes, 8294400);
  assert.ok(hd.estimates.avifQ65 < hd.estimates.webpQ80 && hd.estimates.webpQ80 < hd.estimates.jpegQ85);
  assert.equal(estimateImageSize('1000x1000, 16').rawRgbaBytes, 8000000);
});
test('rejects invalid dimensions and oversized input', () => {
  assert.throws(() => estimateImageSize('0x100'), /between 1 and/);
  assert.throws(() => estimateImageSize('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
