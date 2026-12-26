const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('projectile-motion solves range, apex, and flight time accurately', () => {
  const r = calculate('20, 45, 0, 10');
  assert.ok(Math.abs(r.range - 40) < 1e-9);
  assert.ok(Math.abs(r.maxHeight - 10) < 1e-9);
  assert.ok(Math.abs(r.flightTime - Math.sqrt(8)) < 1e-9);
  assert.ok(Math.abs(r.impactSpeed - 20) < 1e-9);

  const vert = calculate('10, 90, 0, 10');
  assert.equal(Object.is(vert.range, 0), true);
  assert.equal(vert.maxHeight, 5);
  assert.match(format('20, 45'), /Horizontal range/);
  assert.throws(() => calculate('20, 120'), /launch angle/);
  assert.throws(() => calculate('<b>sample</b>'), /2 to 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
