const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('cpc-cpm-ctr-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('1200, 80000, 1600');
  assert.equal(r.cpm, 15); assert.equal(r.ctrPct, 2); assert.equal(r.cpc, 0.75);
  assert.equal(Object.is(calculate('-0, 1000, 0').cpm, 0), true);
  assert.throws(() => calculate('100, 0, 10'), /Impressions must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
