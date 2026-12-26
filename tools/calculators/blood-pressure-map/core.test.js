const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('blood-pressure-map: exact math, modes, and boundary guards', () => {
  const r = calculate('120, 80');
  assert.equal(r.pulsePressure, 40); assert.ok(Math.abs(r.map - 93.333333) < 1e-4);
  assert.throws(() => calculate('80, 120'), /diastolic < systolic/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
