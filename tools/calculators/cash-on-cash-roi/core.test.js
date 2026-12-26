const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('cash-on-cash-roi: exact math, modes, and boundary guards', () => {
  const r = calculate('8400, 70000');
  assert.equal(r.cocPct, 12); assert.equal(r.monthlyCashFlow, 700);
  const m = calculate('700, 70000', 'Monthly Cash Flow & Cash Invested');
  assert.equal(m.cocPct, 12);
  assert.equal(Object.is(calculate('-0, 50000').cocPct, 0), true);
  assert.throws(() => calculate('5000, 0'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
