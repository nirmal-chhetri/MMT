const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cone-volume computes volume, slant height, and surface area', () => {
  const r = calculate('3, 4');
  assert.equal(r.slantHeight, 5);
  assert.ok(Math.abs(r.volume - 12 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.totalSurfaceArea - 24 * Math.PI) < 1e-9);
  assert.match(format('3, 4'), /Slant height \(l\)\s+: 5/);
  assert.throws(() => calculate('0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
