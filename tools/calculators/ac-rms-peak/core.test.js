const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ac-rms-peak: exact math, modes, and boundary guards', () => {
  const r = calculate('120');
  assert.ok(Math.abs(r.peak - 120 * Math.SQRT2) < 1e-9);
  assert.ok(Math.abs(calculate('339.41125497', 'From Peak-to-Peak (Vpp)').rms - 120) < 1e-6);
  assert.equal(Object.is(calculate('-0').rms, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
