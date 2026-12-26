const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('binomial-prob: exact math, modes, and boundary guards', () => {
  const r = calculate('10, 5, 0.5');
  assert.ok(Math.abs(r.exact - 252 / 1024) < 1e-9); assert.equal(r.mean, 5);
  assert.throws(() => calculate('10, 12, 0.5'), /0 <= k <= n/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
