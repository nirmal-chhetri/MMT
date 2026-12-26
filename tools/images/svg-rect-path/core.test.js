const test = require('node:test');
const assert = require('node:assert/strict');
const { rectToPath, MAX_INPUT_BYTES } = require('./core.js');
test('converts sharp and rounded SVG rects into clamped path d strings', () => {
  assert.equal(rectToPath('0, 0, 100, 50, 0').d, 'M 0 0 h 100 v 50 h -100 Z');
  assert.equal(rectToPath('0, 0, 40, 20, 99').r, 10);
  assert.throws(() => rectToPath('0, 0, -10, 20'), /must be positive/);
  assert.throws(() => rectToPath('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
