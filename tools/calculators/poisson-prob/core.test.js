const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('poisson-prob: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 0');
  assert.ok(Math.abs(r.exact - Math.exp(-2)) < 1e-12);
  assert.ok(Math.abs(r.cdf - Math.exp(-2)) < 1e-12);
  assert.throws(() => calculate('0, 2'), /Lambda must be/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
