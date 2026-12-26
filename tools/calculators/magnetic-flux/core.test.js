const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('magnetic-flux: exact math, modes, and boundary guards', () => {
  const r = calculate('0.5, 0.04, 60');
  assert.ok(Math.abs(r.fluxWb - 0.01) < 1e-12);
  assert.equal(Object.is(calculate('0.5, 0.04, 90').fluxWb, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
