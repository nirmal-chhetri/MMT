const test = require('node:test');
const assert = require('node:assert/strict');
const { circleToPath, MAX_INPUT_BYTES } = require('./core.js');
test('converts circle and ellipse geometry to exact SVG arc path', () => {
  assert.equal(circleToPath('50, 50, 40').d, 'M 10 50 a 40 40 0 1 0 80 0 a 40 40 0 1 0 -80 0 Z');
  assert.throws(() => circleToPath('50, 50, 0'), /strictly positive/);
  assert.throws(() => circleToPath('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
