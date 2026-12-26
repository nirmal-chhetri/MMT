const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('doppler-shift: exact math, modes, and boundary guards', () => {
  const r = calculate('440, 34.3, 0, 343');
  assert.ok(Math.abs(r.observedFreqHz - 440 / 0.9) < 1e-9);
  assert.throws(() => calculate('440, 343, 0, 343'), /below wave speed/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
