const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('bread-baker-pct: exact math, modes, and boundary guards', () => {
  const r = calculate('500, 72%, 2%, 20%');
  assert.equal(r.waterG, 360); assert.equal(r.saltG, 10); assert.equal(r.yeastG, 100); assert.equal(r.totalDoughG, 970);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
