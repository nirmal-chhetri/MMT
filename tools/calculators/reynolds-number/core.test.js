const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('reynolds-number: exact math, modes, and boundary guards', () => {
  const r = calculate('1000, 1.5, 0.05, 0.001');
  assert.equal(r.reynoldsNumber, 75000); assert.match(r.regime, /Turbulent/);
  assert.ok(Math.abs(calculate('1.5, 0.05, 1e-6', 'Kinematic Viscosity (v, D, ν)').reynoldsNumber - 75000) < 1e-9);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
