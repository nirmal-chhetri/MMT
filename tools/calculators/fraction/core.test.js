const test = require('node:test');
const assert = require('node:assert/strict');
const { decimalToFraction, simplifyFraction, computeGcdLcm, runFraction, MAX_INPUT_BYTES } = require('./core.js');

test('converts decimals to reduced fractions and mixed numbers and simplifies fractions', () => {
  assert.equal(decimalToFraction('0.375').fraction, '3/8');
  const mixed = decimalToFraction('-2.75');
  assert.equal(mixed.fraction, '-11/4');
  assert.equal(mixed.mixed, '-2 3/4');
  assert.equal(decimalToFraction('0.3333333').approx, '1/3');

  const simp = simplifyFraction('18/24');
  assert.equal(simp.fraction, '3/4');
  assert.equal(simp.decimal, 0.75);

  const simpMixed = simplifyFraction('-2 6/8');
  assert.equal(simpMixed.fraction, '-11/4');
  assert.equal(simpMixed.mixed, '-2 3/4');
});

test('computes exact BigInt GCD and LCM across integer lists', () => {
  const gl = computeGcdLcm('12, 18, 24');
  assert.equal(gl.gcd, '6');
  assert.equal(gl.lcm, '72');

  const big = computeGcdLcm('1000000000000, 1500000000000');
  assert.equal(big.gcd, '500000000000');
  assert.equal(big.lcm, '3000000000000');
  assert.match(runFraction('12, 18, 24', 'Auto'), /LCM\s+: 72/);
});

test('rejects division by zero, all-zero GCD, invalid syntax, and oversized inputs', () => {
  assert.throws(() => simplifyFraction('5/0'), /cannot be zero/);
  assert.throws(() => computeGcdLcm('0, 0'), /non-zero/);
  assert.throws(() => decimalToFraction('not-a-num'), /Enter a decimal/);
  assert.throws(() => runFraction('1'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});
