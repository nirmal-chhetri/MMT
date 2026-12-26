const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('auto-loan computes zero-APR, standard APR, and tax accurately', () => {
  const z = calculate('24000, 4000, 0%, 40');
  assert.equal(z.principal, 20000);
  assert.equal(z.monthlyPayment, 500);
  assert.equal(z.totalInterest, 0);

  const std = calculate('32000, 5000, 6.5%, 60');
  assert.equal(std.principal, 27000);
  assert.ok(Math.abs(std.monthlyPayment - 528.2856) < 0.01);
  assert.match(format('32000, 5000, 6.5%, 60', 'Biweekly Summary'), /Biweekly/);

  const zeroDown = calculate('10000, -0, 0%, 10');
  assert.equal(Object.is(zeroDown.downPayment, 0), true);
  assert.throws(() => calculate('10000, 15000, 5%, 36'), /cannot exceed/);
  assert.throws(() => calculate('<b>sample</b>'), /4 or 5 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
