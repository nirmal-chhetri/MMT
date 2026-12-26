const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('molarity-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('58.44, 58.44, 1');
  assert.equal(r.molarity, 1); assert.equal(r.moles, 1);
  const m = calculate('2, 58.44, 0.5', 'Solve Mass g (molarity M, molarMass, vol L)');
  assert.equal(m.massG, 58.44);
  assert.throws(() => calculate('0, 58.44, 1'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
