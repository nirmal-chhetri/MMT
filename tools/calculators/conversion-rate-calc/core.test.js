const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('conversion-rate-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('4500, 135, 65');
  assert.equal(r.cvrPct, 3); assert.equal(r.totalRevenue, 8775); assert.equal(r.revenuePerVisitor, 1.95);
  assert.equal(Object.is(calculate('1000, -0').cvrPct, 0), true);
  assert.throws(() => calculate('0, 10'), /Visitors must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
