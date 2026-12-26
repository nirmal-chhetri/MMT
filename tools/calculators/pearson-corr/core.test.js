const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('pearson-corr: exact math, modes, and boundary guards', () => {
  const perf = calculate('1, 2\n2, 4\n3, 6');
  assert.ok(Math.abs(perf.r - 1) < 1e-12); assert.ok(Math.abs(perf.rSquared - 1) < 1e-12);
  assert.throws(() => calculate('1, 5\n2, 5\n3, 5'), /zero variance/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
