const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prism-volume computes rectangular, triangular, and general prism metrics', () => {
  const rect = calculate('10, 6, 4');
  assert.equal(rect.volume, 240);
  assert.equal(rect.surfaceArea, 248);

  const tri = calculate('6, 4, 10', 'Triangular Prism (base, triH, length)');
  assert.equal(tri.volume, 120);

  const gen = calculate('25, 20, 8', 'General Prism (baseArea, basePerim, h)');
  assert.equal(gen.volume, 200);
  assert.equal(gen.surfaceArea, 210);
  assert.match(format('10, 6, 4'), /Volume \(lwh\)\s+: 240/);
  assert.throws(() => calculate('10, 0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
