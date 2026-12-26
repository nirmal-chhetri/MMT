const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('thin-lens-eq solves di, f, do, and magnification accurately', () => {
  const r = calculate('10, 30');
  assert.ok(Math.abs(r.imageDistance - 15) < 1e-12);
  assert.ok(Math.abs(r.magnification - (-0.5)) < 1e-12);
  assert.equal(r.nature, 'Real');
  assert.equal(r.orientation, 'Inverted');

  const f = calculate('30, 15', 'Solve Focal Length f (do, di)');
  assert.ok(Math.abs(f.focalLength - 10) < 1e-12);

  const virt = calculate('10, 5');
  assert.ok(Math.abs(virt.imageDistance - (-10)) < 1e-12);
  assert.equal(virt.nature, 'Virtual');
  assert.match(format('10, 30'), /Image dist \(di\)\s+: 15/);
  assert.throws(() => calculate('10, 10'), /at infinity/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 non-zero/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
