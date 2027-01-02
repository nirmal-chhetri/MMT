const test = require('node:test');
const assert = require('node:assert/strict');
const {
  maxInputBytes,
  maxPixels,
  validDimensions,
  fileSize,
  detectImageType,
  validateImageBounds,
  fitTargetBytes
} = require('./core.js');

test('compress: fileSize and validDimensions enforce bounds', () => {
  assert.equal(fileSize(512), '512 B');
  assert.equal(fileSize(1500), '1.5 KB');
  assert.equal(fileSize(2500000), '2.50 MB');
  assert.throws(() => fileSize(-1), /non-negative/);

  assert.equal(validDimensions(4000, 4000), true);
  assert.equal(validDimensions(16384, 1), true);
  assert.equal(validDimensions(16385, 1), false);
  assert.equal(validDimensions(4001, 4000), false);
  assert.equal(validDimensions(0, 100), false);
  assert.equal(validDimensions(100.5, 100), false);
  assert.equal(maxPixels, 16000000);
});

test('compress: magic-byte detection and size bounds', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const fake = new Uint8Array(12);

  assert.equal(detectImageType(png), 'image/png');
  assert.equal(detectImageType(jpg), 'image/jpeg');
  assert.equal(detectImageType(webp), 'image/webp');
  assert.equal(detectImageType(fake), null);

  assert.equal(validateImageBounds(maxInputBytes, png), 'image/png');
  assert.throws(() => validateImageBounds(maxInputBytes + 1, png), /12 MB/);
  assert.throws(() => validateImageBounds(100, fake), /JPEG, PNG, or WebP/);
  assert.throws(() => validateImageBounds(0, png), /non-empty/);
});

test('compress: fitTargetBytes solves quality and downscales when needed', async () => {
  const stub = (w, h, q) => Promise.resolve({ size: Math.round(w * h * (0.05 + q * 0.5)) });

  const already = await fitTargetBytes(stub, 100, 100, 10000);
  assert.equal(already.met, true);
  assert.equal(already.width, 100);
  assert.equal(already.quality, 0.95);

  const byQuality = await fitTargetBytes(stub, 100, 100, 3000);
  assert.equal(byQuality.met, true);
  assert.equal(byQuality.width, 100);
  assert.ok(byQuality.blob.size <= 3000);

  const byScale = await fitTargetBytes(stub, 200, 200, 1500);
  assert.equal(byScale.met, true);
  assert.ok(byScale.width < 200 && byScale.height < 200);
  assert.ok(byScale.blob.size <= 1500);

  const impossible = await fitTargetBytes(() => Promise.resolve({ size: 50000 }), 100, 100, 1000);
  assert.equal(impossible.met, false);

  await assert.rejects(() => fitTargetBytes(stub, 100, 100, 500), /at least 1 KB/);
});
