const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('normal-pdf-cdf: exact math, modes, and boundary guards', () => {
  const r = calculate('0, 0, 1');
  assert.ok(Math.abs(r.pdf - 1 / Math.sqrt(2 * Math.PI)) < 1e-12);
  assert.ok(Math.abs(r.cdf - 0.5) < 1e-7);
  assert.throws(() => calculate('1, 0, 0'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
