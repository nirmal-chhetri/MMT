const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('luggage-linear-dim: exact math, modes, and boundary guards', () => {
  const r = calculate('28, 19, 12');
  assert.equal(r.linearIn, 59); assert.equal(r.fitsCarryOn45, false); assert.equal(r.fitsChecked62, true);
  assert.equal(calculate('22, 14, 9').fitsCarryOn45, true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
