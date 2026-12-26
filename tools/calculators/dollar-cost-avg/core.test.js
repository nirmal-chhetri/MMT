const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('dollar-cost-avg: exact math, modes, and boundary guards', () => {
  const r = calculate('500:100\n500:80\n500:125');
  assert.equal(r.totalInvested, 1500); assert.equal(r.totalShares, 15.25);
  assert.ok(r.avgCostBasis < r.avgMarketPrice);
  assert.throws(() => calculate('500:0'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
