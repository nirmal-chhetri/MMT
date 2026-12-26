const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('thermal-expansion: exact math, modes, and boundary guards', () => {
  const r = calculate('10, 50, 12e-6');
  assert.ok(Math.abs(r.deltaLMm - 6) < 1e-9);
  assert.ok(Math.abs(calculate('10, 50', 'Steel (α=12e-6)').deltaLMm - 6) < 1e-9);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
