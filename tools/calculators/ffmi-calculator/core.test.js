const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ffmi-calculator: exact math, modes, and boundary guards', () => {
  const r = calculate('80, 180, 15%');
  assert.equal(r.leanMassKg, 68); assert.ok(Math.abs(r.ffmi - 68 / 3.24) < 1e-9);
  assert.ok(Math.abs(r.normalizedFfmi - r.ffmi) < 1e-9);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
