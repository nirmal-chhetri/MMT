const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('charles-law: exact math, modes, and boundary guards', () => {
  assert.equal(calculate('2.5, 300, 360').v2, 3);
  assert.equal(calculate('2.5, 300, 3', 'Kelvin: Solve T2 (V1, T1 K, V2)').t2K, 360);
  assert.throws(() => calculate('2, -300, 20', 'Celsius: Solve V2 (V1, T1 °C, T2 °C)'), /absolute zero/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
