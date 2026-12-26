const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('t-score-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('104.5, 100, 12, 36');
  assert.equal(r.standardError, 2); assert.equal(r.tScore, 2.25); assert.equal(r.df, 35);
  assert.equal(Object.is(calculate('100, 100, 10, 25').tScore, 0), true);
  assert.throws(() => calculate('100, 100, 10, 1'), /integer >= 2/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
