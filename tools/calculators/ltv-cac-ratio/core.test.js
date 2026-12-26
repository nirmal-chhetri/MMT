const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ltv-cac-ratio: exact math, modes, and boundary guards', () => {
  const r = calculate('80, 75%, 3%, 600');
  assert.equal(r.monthlyGrossProfit, 60); assert.equal(r.ltv, 2000);
  assert.equal(r.paybackMonths, 10); assert.ok(Math.abs(r.ratio - 2000 / 600) < 1e-9);
  assert.throws(() => calculate('80, 75%, 0%, 600'), /churn/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
