const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('lease-vs-buy-car: exact math, modes, and boundary guards', () => {
  const r = calculate('40000, 38000, 58%, 0.0025, 36');
  assert.equal(r.residual, 23200); assert.equal(r.equivAprPct, 6);
  assert.ok(Math.abs(r.monthlyPayment - ((38000 - 23200) / 36 + (38000 + 23200) * 0.0025)) < 1e-9);
  assert.throws(() => calculate('40000, 20000, 60%, 0.002, 36'), /cannot exceed/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
