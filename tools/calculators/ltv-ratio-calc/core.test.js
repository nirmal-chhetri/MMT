const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ltv-ratio-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('320000, 400000');
  assert.equal(r.ltvPct, 80); assert.equal(r.equity, 80000); assert.equal(r.pmiRequired, false);
  assert.equal(calculate('340000, 400000').pmiRequired, true);
  assert.equal(Object.is(calculate('-0, 400000').ltvPct, 0), true);
  assert.throws(() => calculate('100000, 0'), /property value > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
