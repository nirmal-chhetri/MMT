const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('arc-sector-area computes exact arc, sector, chord, and segment', () => {
  const r = calculate('10, 90');
  assert.ok(Math.abs(r.arcLength - 5 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.sectorArea - 25 * Math.PI) < 1e-10);
  assert.ok(Math.abs(r.chordLength - 10 * Math.SQRT2) < 1e-10);
  assert.ok(Math.abs(r.segmentArea - (25 * Math.PI - 50)) < 1e-10);

  const rad = calculate('10, ' + Math.PI, 'Angle in Radians (radius, rad)');
  assert.ok(Math.abs(rad.angleDeg - 180) < 1e-9);
  assert.match(format('10, 90'), /Arc length/);
  assert.throws(() => calculate('10, 400'), /cannot exceed 360/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
