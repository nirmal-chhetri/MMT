const test = require('node:test');
const assert = require('node:assert/strict');
const { parseSvgDimensions, computeExportSize, prepareRasterSvg } = require('./core.js');

test('svg-to-png: parseSvgDimensions reads width/height, viewBox or fallback', () => {
  assert.deepEqual(parseSvgDimensions('<svg width="120px" height="80"></svg>'), { width: 120, height: 80 });
  assert.deepEqual(parseSvgDimensions('<svg viewBox="0 0 240 160"></svg>'), { width: 240, height: 160 });
  assert.deepEqual(parseSvgDimensions('<svg></svg>'), { width: 512, height: 512 });
});

test('svg-to-png: computeExportSize handles scale, aspect ratio and limits', () => {
  assert.deepEqual(computeExportSize(100, 50, { scale: 2 }), { width: 200, height: 100 });
  assert.deepEqual(computeExportSize(100, 50, { customWidth: 400 }), { width: 400, height: 200 });
  assert.deepEqual(computeExportSize(100, 50, { customHeight: 150 }), { width: 300, height: 150 });
  assert.throws(() => computeExportSize(10000, 10000, { scale: 1 }), /16 megapixels/);
});

test('svg-to-png: prepareRasterSvg sets xmlns, width and height cleanly', () => {
  const out = prepareRasterSvg('<svg viewBox="0 0 10 10" width="10" height="10"><rect/></svg>', 256, 256);
  assert.match(out, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(out, /width="256" height="256"/);
  assert.equal((out.match(/width=/g) || []).length, 1);
  assert.throws(() => prepareRasterSvg('not svg', 100, 100), /Valid sanitized SVG/);
});
