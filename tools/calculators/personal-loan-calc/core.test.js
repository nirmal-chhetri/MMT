const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('personal-loan-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('15000, 9.5%, 36, 3%');
  assert.equal(r.originationFee, 450); assert.equal(r.netDisbursed, 14550);
  const z = calculate('12000, 0%, 24, -0');
  assert.equal(z.monthlyPayment, 500); assert.equal(Object.is(z.originationFee, 0), true);
  assert.throws(() => calculate('0, 9%, 36'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
