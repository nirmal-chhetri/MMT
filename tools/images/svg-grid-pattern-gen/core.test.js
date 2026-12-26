const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSvgGrid, MAX_INPUT_BYTES } = require('./core.js');
test('generates tileable SVG line and dot patterns safely', () => {
  assert.match(buildSvgGrid('24, 1, #cbd5e1', 'Line grid'), /pattern id="g" width="24"/);
  assert.match(buildSvgGrid('16, 2, #64748b', 'Dot grid'), /<circle cx="8" cy="8" r="2"/);
  assert.throws(() => buildSvgGrid('2, 1, #fff'), /4–200/);
  assert.throws(() => buildSvgGrid('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
