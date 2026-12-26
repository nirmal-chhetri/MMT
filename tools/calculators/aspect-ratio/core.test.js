const test = require('node:test');
const assert = require('node:assert/strict');
const { simplifyRatio, scaleHeight, scaleWidth, MAX_DIM, MAX_INPUT_BYTES } = require('./core.js');

test('simplifies common ratios and identifies orientation and presets', () => {
  const hd = simplifyRatio(1920, 1080);
  assert.equal(hd.ratioText, '16:9');
  assert.equal(hd.orientation, 'Landscape');
  assert.equal(hd.preset, '16:9 Widescreen (HD / 4K)');

  const sq = simplifyRatio(512, 512);
  assert.equal(sq.ratioText, '1:1');
  assert.equal(sq.orientation, 'Square');

  const port = simplifyRatio(1080, 1920);
  assert.equal(port.ratioText, '9:16');
  assert.equal(port.orientation, 'Portrait');
});

test('scales target width and height proportionally', () => {
  assert.equal(scaleHeight(1920, 1080, 1280), 720);
  assert.equal(scaleWidth(1920, 1080, 2160), 3840);
});

test('rejects zero, negative, non-finite, or oversized dimensions', () => {
  assert.throws(() => simplifyRatio(0, 1080), /positive number/);
  assert.throws(() => simplifyRatio(1920, -10), /positive number/);
  assert.throws(() => scaleHeight(1920, 1080, MAX_DIM + 1), /positive number/);
  assert.throws(() => simplifyRatio('1'.repeat(MAX_INPUT_BYTES + 1), '1080'), /1,024 byte limit/);
});

test('regression: handles tiny fractional dimensions without 0:0 and bounds scaled outputs to MAX_DIM', () => {
  const tinySq = simplifyRatio(0.00001, 0.00001);
  assert.equal(tinySq.ratioText, '1:1');
  assert.equal(tinySq.orientation, 'Square');

  const tinyHd = simplifyRatio(0.000016, 0.000009);
  assert.equal(tinyHd.ratioText, '16:9');

  const tinySkew = simplifyRatio(0.00001, 1);
  assert.equal(tinySkew.ratioText, '1:100000');
  assert.equal(tinySkew.decimal, 0.00001);

  assert.throws(() => scaleHeight(1, MAX_DIM, MAX_DIM), /at most/);
  assert.throws(() => scaleWidth(MAX_DIM, 1, MAX_DIM), /at most/);
});
