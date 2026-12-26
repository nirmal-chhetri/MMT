const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pythagorean solves hypotenuse and missing leg accurately', () => {
  const h = calculate('3, 4');
  assert.equal(h.c, 5);
  assert.equal(h.area, 6);
  const leg = calculate('5, 13', 'Find Missing Leg (a, c)');
  assert.equal(leg.b, 12);
  assert.match(format('3, 4'), /Hypotenuse c\s+: 5/);
  assert.throws(() => calculate('5, 5', 'Find Missing Leg (a, c)'), /strictly greater/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
