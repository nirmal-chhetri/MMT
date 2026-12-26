const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('heron-triangle computes exact area, inradius, and circumradius', () => {
  const r = calculate('3, 4, 5');
  assert.equal(r.semiperimeter, 6);
  assert.equal(r.area, 6);
  assert.equal(r.inradius, 1);
  assert.equal(r.circumradius, 2.5);

  const s = calculate('7, 8, 9');
  assert.ok(Math.abs(s.area - 12 * Math.sqrt(5)) < 1e-10);
  assert.match(format('7, 8, 9'), /Semiperimeter \(s\): 12/);
  assert.throws(() => calculate('1, 2, 10'), /triangle inequality/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
