const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('arithmetic-series: exact math, modes, and boundary guards', () => {
  const r = calculate('3, 5, 10');
  assert.equal(r.nthTerm, 48); assert.equal(r.sum, 255);
  assert.equal(Object.is(calculate('-0, 0, 5').sum, 0), true);
  assert.throws(() => calculate('1, 2, 0'), /between 1/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
