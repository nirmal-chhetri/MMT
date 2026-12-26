const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sinh-cosh-tanh: exact math, modes, and boundary guards', () => {
  const z = calculate('-0');
  assert.equal(Object.is(z.sinh, 0), true); assert.equal(z.cosh, 1); assert.equal(Object.is(z.tanh, 0), true);
  const inv = calculate('0.5', 'Inverse (asinh, acosh, atanh)');
  assert.equal(inv.acosh, null); assert.ok(Math.abs(inv.atanh - Math.atanh(0.5)) < 1e-12);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
