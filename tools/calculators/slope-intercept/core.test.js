const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('slope-intercept solves standard, horizontal, and vertical lines', () => {
  const r = calculate('1, 2, 5, 10');
  assert.equal(r.slope, 2);
  assert.equal(r.yIntercept, 0);
  assert.equal(r.equation, 'y = 2x');

  const v = calculate('3, 1, 3, 9');
  assert.equal(v.vertical, true);
  assert.equal(v.equation, 'x = 3');

  const h = calculate('0, 5, 4, 5');
  assert.equal(Object.is(h.slope, 0), true);
  assert.match(format('1, 2, 5, 10'), /Equation\s+: y = 2x/);
  assert.throws(() => calculate('2, 2, 2, 2'), /must be distinct/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 coordinates/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
