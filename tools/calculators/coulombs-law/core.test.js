const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('coulombs-law: exact math, modes, and boundary guards', () => {
  const r = calculate('2, -3, 0.5');
  assert.ok(Math.abs(r.forceMagnitudeN - 8.9875517923e9 * 6e-12 / 0.25) < 1e-9);
  assert.match(r.interaction, /Attractive/);
  assert.equal(Object.is(calculate('-0, 3, 1').forceMagnitudeN, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
