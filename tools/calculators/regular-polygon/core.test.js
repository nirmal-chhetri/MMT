const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('regular-polygon computes exact hexagon and square geometry', () => {
  const hex = calculate('6, 10');
  assert.equal(hex.perimeter, 60);
  assert.ok(Math.abs(hex.area - 150 * Math.sqrt(3)) < 1e-9);
  assert.equal(hex.interiorAngle, 120);
  assert.ok(Math.abs(hex.circumradius - 10) < 1e-9);

  const sq = calculate('4, 5');
  assert.ok(Math.abs(sq.area - 25) < 1e-9);
  assert.match(format('6, 10'), /Perimeter\s+: 60/);
  assert.throws(() => calculate('2, 10'), /between 3/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
