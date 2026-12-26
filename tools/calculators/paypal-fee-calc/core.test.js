const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('paypal-fee-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('100');
  assert.ok(Math.abs(r.fee - 3.98) < 1e-9); assert.ok(Math.abs(r.net - 96.02) < 1e-9);
  const rev = calculate('100', 'Target Net → Invoice Amount');
  assert.ok(Math.abs(rev.gross * (1 - 0.0349) - 0.49 - 100) < 1e-9);
  assert.equal(Object.is(calculate('-0').fee, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
