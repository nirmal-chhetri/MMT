const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rectangle-calculator computes area, perimeter, and diagonal', () => {
  const r = calculate('12, 5');
  assert.equal(r.area, 60);
  assert.equal(r.perimeter, 34);
  assert.equal(r.diagonal, 13);
  assert.match(format('12, 5'), /Diagonal\s+: 13/);
  assert.throws(() => calculate('0, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /two numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
