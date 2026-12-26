const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('chi-square-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('22:20\n18:20\n25:20\n15:20');
  assert.equal(r.df, 3); assert.ok(Math.abs(r.chiSquare - 2.9) < 1e-9);
  assert.ok(Math.abs(r.pValue - 0.4073) < 0.002);
  const exact = calculate('10:10\n20:20');
  assert.equal(Object.is(exact.chiSquare, 0), true); assert.equal(exact.pValue, 1);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
