const test = require('node:test');
const assert = require('node:assert/strict');
const { cropBounds, strokesToSvg, typedToSvg } = require('./core.js');

test('signature-maker: cropBounds returns null for empty strokes and tight box with padding', () => {
  assert.equal(cropBounds([]), null);
  const bounds = cropBounds([[[100, 50], [200, 90]], [[150, 40]]], 10);
  assert.deepEqual(bounds, { minX: 90, minY: 30, width: 120, height: 70 });
});

test('signature-maker: strokesToSvg generates valid transparent SVG and validates color/width', () => {
  const svg = strokesToSvg([[[20, 30], [60, 40], [90, 25]]], { color: '#1d4ed8', strokeWidth: 4 });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /stroke="#1d4ed8"/);
  assert.match(svg, /stroke-width="4"/);
  assert.match(svg, /Q /);
  assert.throws(() => strokesToSvg([]), /Draw a signature/);
  assert.throws(() => strokesToSvg([[[1, 1]]], { color: 'red;alert(1)' }), /hex pen color/);
  assert.throws(() => strokesToSvg([[[1, 1]]], { strokeWidth: 30 }), /between 1 and 16/);
});

test('signature-maker: typedToSvg escapes XML entities safely', () => {
  const svg = typedToSvg('A & B <test>', { style: 'serif', color: '#111827' });
  assert.ok(svg.includes('A &amp; B &lt;test&gt;'));
  assert.ok(!svg.includes('<test>'));
  assert.throws(() => typedToSvg('   '), /Type a signature/);
  assert.throws(() => typedToSvg('a'.repeat(81)), /80 characters/);
});
