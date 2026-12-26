const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('future-value projects lump sum and periodic contributions', () => {
  const lump = calculate('1000, 10%, 2');
  assert.ok(Math.abs(lump.futureValue - 1210) < 1e-9);

  const zero = calculate('1000, 0%, 5, 200');
  assert.equal(zero.futureValue, 2000);
  assert.equal(zero.interestEarned, 0);
  assert.equal(Object.is(calculate('-0, 5%, 10').futureValue, 0), true);
  assert.match(format('10000, 6%, 10, 500'), /Future value/);
  assert.throws(() => calculate('1000, -100%, 5'), /Rate must be/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
