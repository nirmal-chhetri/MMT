const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sig-figs-round: exact math, modes, and boundary guards', () => {
  const r = calculate('0.004560, 3');
  assert.equal(r.inputSigFigs, 4); assert.equal(r.rounded, '0.00456'); assert.equal(r.scientific, '4.56e-3');
  assert.equal(calculate('1200').inputSigFigs, 2);
  assert.equal(calculate('1200.').inputSigFigs, 4);
  assert.throws(() => calculate('12.3, 20'), /integer 1–15/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
