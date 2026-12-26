const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cylinder-volume computes exact volume and surface areas', () => {
  const r = calculate('4, 10');
  assert.ok(Math.abs(r.volume - 160 * Math.PI) < 1e-9);
  assert.ok(Math.abs(r.totalSurfaceArea - 112 * Math.PI) < 1e-9);
  assert.match(format('4, 10'), /Volume/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
