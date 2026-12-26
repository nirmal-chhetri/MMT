const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('permutations-combinations computes exact BigInt nPr and nCr', () => {
  const r = calculate('10, 3');
  assert.equal(r.permutations, '720');
  assert.equal(r.combinations, '120');

  const rep = calculate('5, 3', 'With Repetition (n^r & C(n+r-1,r))');
  assert.equal(rep.permutations, '125');
  assert.equal(rep.combinations, '35');

  const z = calculate('5, -0');
  assert.equal(Object.is(z.r, 0), true);
  assert.equal(z.combinations, '1');
  assert.match(format('10, 3'), /Combinations nCr : 120/);
  assert.throws(() => calculate('3, 5'), /cannot exceed n/);
  assert.throws(() => calculate('<b>sample</b>'), /2 non-negative integers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
