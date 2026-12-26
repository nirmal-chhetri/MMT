const test = require('node:test');
const assert = require('node:assert/strict');
const {
  maxInputBytes,
  maxPixels,
  validDimensions,
  fileSize,
  scaledDimensions
} = require('./core.js');

test('resize: calculates proportional dimensions and formats fileSize', () => {
  assert.deepEqual(scaledDimensions(1920, 1080, 960, null), { width: 960, height: 540 });
  assert.deepEqual(scaledDimensions(1000, 500, null, 250), { width: 500, height: 250 });
  assert.equal(fileSize(2048), '2.0 KB');
  assert.equal(maxInputBytes, 12000000);
  assert.equal(maxPixels, 16000000);
});

test('resize: rejects invalid or out-of-bounds dimensions', () => {
  assert.equal(validDimensions(4000, 4000), true);
  assert.equal(validDimensions(4001, 4001), false);
  assert.throws(() => scaledDimensions(1000, 1000, 5000, null), /16 megapixels/);
  assert.throws(() => scaledDimensions(1000, 1000, 0, null), /whole pixels/);
  assert.throws(() => scaledDimensions(20000, 1, 100, null), /Source dimensions/);
});
