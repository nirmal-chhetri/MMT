const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pe-ratio computes P/E multiple, earnings yield, and target price', () => {
  const r = calculate('150, 6.25');
  assert.equal(r.peRatio, 24);
  assert.ok(Math.abs(r.earningsYieldPct - (100 / 24)) < 1e-9);

  const tgt = calculate('6.25, 24', 'Target Price (eps, targetPE)');
  assert.equal(tgt.price, 150);
  assert.match(format('150, 6.25'), /P\/E ratio\s+: 24×/);
  assert.throws(() => calculate('150, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
