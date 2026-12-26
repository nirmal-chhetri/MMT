const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wheatstone-bridge: exact math, modes, and boundary guards', () => {
  assert.equal(calculate('1000, 2000, 1500').rx, 3000);
  const b = calculate('1000, 2000, 1500, 3000, 10', 'Bridge Output Vg (R1, R2, R3, R4, Vin)');
  assert.equal(Object.is(b.bridgeVoltageV, 0), true); assert.equal(b.balanced, true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
