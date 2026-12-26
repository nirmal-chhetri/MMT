const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('density-mass-vol solves density, mass, and volume accurately', () => {
  const r = calculate('7850, 1');
  assert.equal(r.density, 7850);
  assert.equal(r.densityGCm3, 7.85);

  assert.equal(calculate('1000, 2.5', 'Solve Mass (density kg/m³, vol m³)').mass, 2500);
  assert.equal(calculate('2500, 1000', 'Solve Volume (mass kg, density kg/m³)').volume, 2.5);
  assert.equal(Object.is(calculate('-0, 1').density, 0), true);
  assert.match(format('7850, 1'), /7\.85 g\/cm³/);
  assert.throws(() => calculate('100, 0'), /volume > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
