const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('saas-mrr-arr: exact math, modes, and boundary guards', () => {
  const r = calculate('250, 49, 15, 5');
  assert.equal(r.mrr, 12250); assert.equal(r.arr, 147000); assert.equal(r.netNewMrr, 490);
  assert.equal(Object.is(calculate('-0, 49').mrr, 0), true);
  assert.throws(() => calculate('-5, 49'), /cannot be negative/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
