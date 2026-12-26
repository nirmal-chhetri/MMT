const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('opamp-gain-calc: exact math, modes, and boundary guards', () => {
  const ni = calculate('10000, 1000, 0.5');
  assert.equal(ni.gain, 11); assert.equal(ni.vout, 5.5);
  const inv = calculate('10000, 1000, 0.5', 'Inverting (-Rf/Rin)');
  assert.equal(inv.gain, -10); assert.equal(inv.gainDb, 20);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
