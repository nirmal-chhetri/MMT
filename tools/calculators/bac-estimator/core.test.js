const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('bac-estimator: exact math, modes, and boundary guards', () => {
  const r = calculate('3, 170, 2');
  assert.ok(r.bacPct > 0.04 && r.bacPct < 0.06);
  assert.equal(Object.is(calculate('-0, 170, 1').bacPct, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
