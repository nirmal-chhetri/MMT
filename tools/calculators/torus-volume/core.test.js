const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('torus-volume calculates exact volume, surface area, and diameters', () => {
  const r = calculate('10, 3');
  assert.ok(Math.abs(r.volume - 2 * Math.PI * Math.PI * 10 * 9) < 1e-9);
  assert.ok(Math.abs(r.surfaceArea - 4 * Math.PI * Math.PI * 10 * 3) < 1e-9);
  assert.equal(r.outerDiameter, 26);
  assert.equal(r.innerDiameter, 14);

  const horn = calculate('5, 5');
  assert.equal(Object.is(horn.innerDiameter, 0), true);
  assert.match(format('10, 3'), /Outer \/ Inner Ø\s+: 26 \/ 14/);
  assert.throws(() => calculate('2, 5'), /must be >= minor radius/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
