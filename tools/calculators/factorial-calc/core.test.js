const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('factorial-calc computes exact n!, n!!, and trailing zeros', () => {
  const r = calculate('20');
  assert.equal(r.exact, '2432902008176640000');
  assert.equal(r.trailingZeros, 4);

  const z = calculate('-0');
  assert.equal(Object.is(z.n, 0), true);
  assert.equal(z.exact, '1');

  const dbl = calculate('7', 'Double Factorial (n!!)');
  assert.equal(dbl.exact, '105');
  assert.match(format('20'), /Trailing zeros\s+: 4/);
  assert.throws(() => calculate('-5'), /between 0 and 500/);
  assert.throws(() => calculate('501'), /between 0 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /non-negative integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
