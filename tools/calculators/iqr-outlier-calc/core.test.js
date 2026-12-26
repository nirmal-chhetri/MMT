const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('iqr-outlier-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('10, 12, 14, 15, 16, 18, 19, 20, 48');
  assert.equal(r.q1, 14); assert.equal(r.median, 16); assert.equal(r.q3, 19);
  assert.equal(r.iqr, 5); assert.deepEqual(r.outliers, [48]);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
