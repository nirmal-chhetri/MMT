const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('inventory-turnover: exact math, modes, and boundary guards', () => {
  const r = calculate('450000, 75000');
  assert.equal(r.turnover, 6); assert.ok(Math.abs(r.dioDays - 365 / 6) < 1e-9);
  const r3 = calculate('450000, 50000, 100000', 'COGS, Begin Inv., End Inv.');
  assert.equal(r3.avgInventory, 75000); assert.equal(r3.turnover, 6);
  assert.equal(Object.is(calculate('-0, 1000').turnover, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
