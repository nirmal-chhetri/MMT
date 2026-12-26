const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('geometric-series: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 0.5, 4');
  assert.equal(r.nthTerm, 0.25); assert.equal(r.sum, 3.75); assert.equal(r.infiniteSum, 4);
  assert.equal(calculate('3, 1, 5').sum, 15);
  assert.throws(() => calculate('2, 2, 0'), /between 1/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
