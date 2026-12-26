const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('polar-cartesian converts accurately between (x,y) and (r,theta)', () => {
  const p = calculate('3, 4');
  assert.equal(p.r, 5);
  assert.ok(Math.abs(p.thetaDeg - 53.13010235) < 1e-6);

  const c = calculate('10, 90', 'Polar (r, θ°) → Cartesian');
  assert.equal(Object.is(c.x, 0), true);
  assert.equal(c.y, 10);
  assert.match(format('3, 4'), /Radius \(r\)\s+: 5/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
