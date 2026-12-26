const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('student-loan-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('35000, 5.5%, 10, 100');
  assert.ok(r.monthsSaved >= 20 && r.interestSaved > 2000);
  const z = calculate('12000, 0%, 5, -0');
  assert.equal(z.baseMonthly, 200); assert.equal(z.totalInterest, 0);
  assert.throws(() => calculate('0, 5%, 10'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
