const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('fibonacci-gen generates exact BigInt terms and sum', () => {
  const r = calculate('10');
  assert.equal(r.nth, '55');
  assert.equal(r.sum, '143');
  assert.equal(r.sequence.length, 11);

  const big = calculate('100', 'Nth Term F(n) Only');
  assert.equal(big.nth, '354224848179261915075');

  const z = calculate('-0');
  assert.equal(Object.is(z.n, 0), true);
  assert.equal(z.nth, '0');
  assert.match(format('15'), /610/);
  assert.throws(() => calculate('501'), /between 0 and 500/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
