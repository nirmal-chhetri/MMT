const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('resonant-lc-freq: exact math, modes, and boundary guards', () => {
  const r = calculate('10, 100');
  assert.ok(Math.abs(r.freqHz - 1 / (2 * Math.PI * Math.sqrt(10e-6 * 100e-12))) < 1e-3);
  assert.ok(Math.abs(r.impedanceOhm - Math.sqrt(10e-6 / 100e-12)) < 1e-6);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
