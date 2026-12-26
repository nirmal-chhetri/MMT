const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('mortgage-points: exact math, modes, and boundary guards', () => {
  const r = calculate('400000, 6.75%, 6.25%, 2, 30');
  assert.equal(r.pointsCost, 8000); assert.ok(r.monthlySavings > 120 && r.breakEvenMonths < 70);
  assert.throws(() => calculate('400000, 6%, 6.5%, 1, 30'), /must be lower/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
