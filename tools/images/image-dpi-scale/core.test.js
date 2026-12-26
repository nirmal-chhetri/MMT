const test = require('node:test');
const assert = require('node:assert/strict');
const { calcDpiScale, MAX_INPUT_BYTES } = require('./core.js');
test('converts between pixels and physical print dimensions at target DPI', () => {
  const r = calcDpiScale('3000x2000, 300', 'Pixels → Print size');
  assert.equal(r.widthIn, 10);
  assert.equal(r.heightIn, 6.67);
  assert.equal(calcDpiScale('8x10, 300', 'Print inches → Pixels').widthPx, 2400);
  assert.throws(() => calcDpiScale('100x100, 5'), /between 10 and 4,800/);
  assert.throws(() => calcDpiScale('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
