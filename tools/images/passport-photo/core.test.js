const test = require('node:test');
const assert = require('node:assert/strict');
const {
  PRESETS,
  getPreset,
  computeCoverCrop,
  computeSheetLayout,
  fitPhotoBytes
} = require('./core.js');

test('passport-photo: presets and cover crop stay inside source bounds', () => {
  assert.ok(PRESETS.length >= 5);
  assert.equal(getPreset('us-passport').width, 600);
  assert.equal(getPreset('exam-signature').defaultMaxKb, 20);
  assert.equal(getPreset('unknown').id, 'us-passport');

  const wide = computeCoverCrop(1200, 600, 600, 600, 1, 0, 0);
  assert.deepEqual(wide, { sx: 300, sy: 0, sw: 600, sh: 600 });

  const zoomedPan = computeCoverCrop(1200, 600, 600, 600, 2, 1, -1);
  assert.equal(zoomedPan.sw, 300);
  assert.equal(zoomedPan.sh, 300);
  assert.equal(zoomedPan.sx, 900);
  assert.equal(zoomedPan.sy, 0);

  assert.throws(() => computeCoverCrop(0, 600, 600, 600), /positive/);
});

test('passport-photo: computeSheetLayout maximizes non-overlapping 4x6 tiles', () => {
  const layout = computeSheetLayout(600, 600, 1800, 1200, 24);
  assert.ok(layout.count >= 2);
  for (const p of layout.positions) {
    assert.ok(p.x >= 0 && p.y >= 0);
    assert.ok(p.x + p.w <= 1800 && p.y + p.h <= 1200);
  }
  const eu = computeSheetLayout(413, 531, 1800, 1200, 24);
  assert.equal(eu.count, 8);
});

test('passport-photo: fitPhotoBytes binary searches JPEG quality', async () => {
  const encode = async q => ({ size: Math.round(q * 100000) });
  const hit = await fitPhotoBytes(encode, 50000);
  assert.equal(hit.met, true);
  assert.ok(hit.blob.size <= 50000 && hit.blob.size >= 40000);

  const easy = await fitPhotoBytes(encode, 150000);
  assert.equal(easy.met, true);
  assert.equal(easy.quality, 0.95);

  const impossible = await fitPhotoBytes(async () => ({ size: 80000 }), 20000);
  assert.equal(impossible.met, false);

  await assert.rejects(() => fitPhotoBytes(encode, 500), /at least 1 KB/);
});
