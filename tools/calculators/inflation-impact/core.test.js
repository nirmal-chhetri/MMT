const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('inflation-impact computes future cost and purchasing power accurately', () => {
  const r = calculate('1000, 10%, 2');
  assert.ok(Math.abs(r.futureCost - 1210) < 1e-9);
  assert.ok(Math.abs(r.purchasingPower - 1000 / 1.21) < 1e-9);
  assert.ok(Math.abs(r.cumulativeInflationPct - 21) < 1e-9);
  assert.match(format('1000, 3%, 10'), /Future cost eq\.\s+: 1343\.92/);
  assert.throws(() => calculate('-10, 3%, 5'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
