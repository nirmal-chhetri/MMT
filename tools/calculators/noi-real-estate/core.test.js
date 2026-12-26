const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('noi-real-estate: exact math, modes, and boundary guards', () => {
  const r = calculate('48000, 5%, 14000');
  assert.equal(r.effectiveGrossIncome, 45600); assert.equal(r.noi, 31600);
  assert.equal(Object.is(calculate('-0, 0%, 0').noi, 0), true);
  assert.throws(() => calculate('48000, 120%, 10000'), /vacancy/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
