const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('prime-factorization computes canonical factors and divisor metrics', () => {
  const r = calculate('360');
  assert.equal(r.canonical, '2^3 × 3^2 × 5');
  assert.equal(r.divisorCount, 24);
  assert.equal(r.divisorSum, 1170);

  const p = calculate('999983');
  assert.equal(p.isPrime, true);
  assert.equal(p.canonical, '999983');
  assert.match(format('360'), /Canonical form\s+: 2\^3 × 3\^2 × 5/);
  assert.throws(() => calculate('1'), /between 2/);
  assert.throws(() => calculate('<b>sample</b>'), /positive integer/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
