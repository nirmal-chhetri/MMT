const test = require('node:test');
const assert = require('node:assert/strict');
const {
  MAX_INPUT_BYTES,
  SUPPORTED_FORMATS,
  validateInputSize,
  validateFormat,
  defaultTargetFormat,
  normalizeQuality,
  buildDownloadFilename
} = require('./core.js');

test('keeps PNG, JPEG, and WebP supported and selects sensible target formats', () => {
  assert.deepEqual(SUPPORTED_FORMATS, ['image/png', 'image/jpeg', 'image/webp']);
  assert.equal(defaultTargetFormat('image/png'), 'image/webp');
  assert.equal(defaultTargetFormat('image/jpeg'), 'image/png');
  assert.equal(defaultTargetFormat('image/webp'), 'image/png');
});

test('validates quality, download filename privacy, and 12 MB input bound', () => {
  assert.equal(normalizeQuality(80, 'image/webp'), 0.8);
  assert.equal(normalizeQuality(50, 'image/png'), 1);
  assert.equal(buildDownloadFilename('image/jpeg'), 'mmt-converted.jpg');
  assert.equal(buildDownloadFilename('image/webp'), 'mmt-converted.webp');

  assert.throws(() => validateFormat('image/gif'), /PNG, JPEG, or WebP/);
  assert.throws(() => normalizeQuality(5, 'image/jpeg'), /10% and 100%/);
  assert.throws(() => validateInputSize(MAX_INPUT_BYTES + 1), /12 MB/);
});
