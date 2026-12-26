const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('roas-calculator: exact math, modes, and boundary guards', () => {
  const r = calculate('15000, 3000, 40%');
  assert.equal(r.roas, 5); assert.equal(r.breakEvenRoas, 2.5); assert.equal(r.netProfit, 3000);
  assert.equal(Object.is(calculate('-0, 1000').roas, 0), true);
  assert.throws(() => calculate('5000, 0'), /Ad spend must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
