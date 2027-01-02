const test = require('node:test');
const assert = require('node:assert/strict');
const {
  COMPRESS_PRESETS,
  COMPRESS_LADDER,
  parseTargetBytes,
  solveTargetPdf
} = require('./core.js');

test('pdf-compress: parseTargetBytes handles blank, valid KB and bounds', () => {
  assert.deepEqual(COMPRESS_PRESETS, [100, 200, 500, 1000]);
  assert.equal(parseTargetBytes(''), 0);
  assert.equal(parseTargetBytes('  '), 0);
  assert.equal(parseTargetBytes(200), 204800);
  assert.equal(parseTargetBytes('100'), 102400);
  assert.throws(() => parseTargetBytes(5), /between 10 and 25,000 KB/);
  assert.throws(() => parseTargetBytes(30000), /between 10 and 25,000 KB/);
  assert.throws(() => parseTargetBytes('abc'), /between 10 and 25,000 KB/);
});

test('pdf-compress: solveTargetPdf picks sharpest fit, falls back to smallest and honors cancel', async () => {
  const sizesByIdx = [600000, 420000, 250000, 180000, 110000, 75000];
  const makePass = () => async step => {
    const idx = COMPRESS_LADDER.indexOf(step);
    return { name: 'out.pdf', blob: { size: sizesByIdx[idx] } };
  };

  // Fits sharply at index 0 (600 KB <= 700 KB)
  const sharp = await solveTargetPdf(makePass(), 700000);
  assert.equal(sharp.met, true);
  assert.equal(sharp.dpi, '150');
  assert.ok(sharp.passes <= 4);

  // Medium target: 200 KB -> sharpest fit is index 3 (180 KB, 72 dpi Q45)
  const mid = await solveTargetPdf(makePass(), 200000);
  assert.equal(mid.met, true);
  assert.equal(mid.blob.size, 180000);
  assert.equal(mid.dpi, '72');
  assert.equal(mid.quality, 45);
  assert.ok(mid.passes <= 4);

  // Unreachable target: 50 KB -> met false, smallest result (75 KB)
  const impossible = await solveTargetPdf(makePass(), 50000);
  assert.equal(impossible.met, false);
  assert.equal(impossible.blob.size, 75000);

  // Canceled pass returns null immediately
  const canceled = await solveTargetPdf(async () => null, 200000);
  assert.equal(canceled, null);

  await assert.rejects(() => solveTargetPdf(makePass(), 1000), /at least 10 KB/);
});
