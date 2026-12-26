const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ellipse-area computes area, eccentricity, focus, and perimeter', () => {
  const r = calculate('10, 6');
  assert.ok(Math.abs(r.area - 60 * Math.PI) < 1e-10);
  assert.equal(r.focalDistance, 8);
  assert.equal(r.eccentricity, 0.8);

  const circ = calculate('5, 5');
  assert.equal(Object.is(circ.eccentricity, 0), true);
  assert.ok(Math.abs(circ.perimeter - 10 * Math.PI) < 1e-10);
  assert.match(format('10, 6'), /Eccentricity \(e\)\s+: 0\.8/);
  assert.throws(() => calculate('10, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
