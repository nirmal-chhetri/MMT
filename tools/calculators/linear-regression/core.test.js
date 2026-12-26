const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('linear-regression: exact math, modes, and boundary guards', () => {
  const r = calculate('0, 1\n1, 3\n2, 5\n3, 7');
  assert.equal(r.slope, 2); assert.equal(r.intercept, 1); assert.equal(r.rSquared, 1); assert.equal(r.rmse, 0);
  assert.throws(() => calculate('2, 1\n2, 5'), /identical/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
