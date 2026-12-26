const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('golden-ratio-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('100');
  assert.ok(Math.abs(r.longerA / r.shorterB - r.phi) < 1e-10);
  const a = calculate('100', 'From Longer Part (a)');
  assert.ok(Math.abs(a.total - 100 * a.phi) < 1e-9);
  assert.throws(() => calculate('0'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
