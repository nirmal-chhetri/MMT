const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('stock-return-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('100, 145, 50, 120');
  assert.equal(r.costBasis, 5000); assert.equal(r.totalProfit, 2370); assert.equal(r.totalReturnPct, 47.4);
  assert.equal(Object.is(calculate('100, 100, 10, -0').totalProfit, 0), true);
  assert.throws(() => calculate('0, 100, 10'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
