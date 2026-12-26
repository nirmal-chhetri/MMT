const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('lean-body-mass: exact math, modes, and boundary guards', () => {
  const r = calculate('75, 178');
  assert.ok(Math.abs(r.boerKg - (0.407 * 75 + 0.267 * 178 - 19.2)) < 1e-9);
  assert.ok(r.boerKg > 55 && r.boerKg < 65);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
