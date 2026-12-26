const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ebay-margin-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('100, 40, 10, 13%, 0.30');
  assert.equal(r.fee, 13.3); assert.equal(r.netProfit, 36.7); assert.equal(r.marginPct, 36.7);
  assert.throws(() => calculate('0, 10'), /Sold price must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
