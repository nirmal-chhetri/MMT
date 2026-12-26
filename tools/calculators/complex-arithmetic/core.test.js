const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('complex-arithmetic performs +, -, *, / accurately', () => {
  const r = calculate('3+4i, 1-2i');
  assert.deepEqual(r.add, [4, 2]);
  assert.deepEqual(r.sub, [2, 6]);
  assert.deepEqual(r.mul, [11, -2]);
  assert.deepEqual(r.div, [-1, 2]);
  assert.equal(r.polar1.r, 5);

  const z = calculate('-0+0i, 0+0i');
  assert.equal(Object.is(z.add[0], 0), true);
  assert.equal(z.div, null);
  assert.match(format('3+4i, 1-2i'), /z1 ÷ z2\s+: -1 \+ 2i/);
  assert.throws(() => calculate('3+4i, 0', 'Divide (z1 ÷ z2)'), /Cannot divide by 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 complex numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
