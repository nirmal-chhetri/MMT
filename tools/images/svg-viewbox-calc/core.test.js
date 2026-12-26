const test = require('node:test');
const assert = require('node:assert/strict');
const { calcViewBox, MAX_INPUT_BYTES } = require('./core.js');
test('computes padded, zoomed, and square-contained SVG viewBox attributes accurately', () => {
  assert.equal(calcViewBox('0 0 24 24, 2', 'Pad viewBox').viewBox, '-2 -2 28 28');
  assert.equal(calcViewBox('0 0 100 100, 2', 'Scale zoom').viewBox, '25 25 50 50');
  assert.equal(calcViewBox('0 0 160 90, 0', 'Square crop (contain)').viewBox, '0 -35 160 160');
});
test('rejects non-positive dimensions and oversized input', () => {
  assert.throws(() => calcViewBox('0 0 0 24'), /strictly positive/);
  assert.throws(() => calcViewBox('0 '.repeat(MAX_INPUT_BYTES)), /512 byte limit/);
});
