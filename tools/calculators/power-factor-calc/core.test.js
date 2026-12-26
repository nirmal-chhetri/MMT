const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('power-factor-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('80, 100, 0.95');
  assert.equal(r.pf, 0.8); assert.equal(r.kvar, 60); assert.ok(r.correctionKvar > 33 && r.correctionKvar < 34);
  assert.throws(() => calculate('120, 100'), /0 <= kW <= kVA/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
