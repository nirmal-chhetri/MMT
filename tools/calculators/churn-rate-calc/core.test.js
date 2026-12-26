const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('churn-rate-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('500, 15');
  assert.equal(r.monthlyChurnPct, 3); assert.equal(r.retentionPct, 97);
  assert.ok(Math.abs(r.avgLifetimeMonths - 500 / 15) < 1e-9);
  assert.equal(Object.is(calculate('500, -0').monthlyChurnPct, 0), true);
  assert.throws(() => calculate('100, 120'), /0 <= lost <= starting/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
