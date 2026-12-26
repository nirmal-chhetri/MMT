const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('three-phase-power: exact math, modes, and boundary guards', () => {
  const r = calculate('400, 25, 0.8');
  assert.ok(Math.abs(r.apparentVa - Math.sqrt(3) * 10000) < 1e-9);
  assert.ok(Math.abs(r.realW - Math.sqrt(3) * 8000) < 1e-9);
  assert.equal(Object.is(calculate('400, -0, 1').realW, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
