const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('half-life-decay: exact math, modes, and boundary guards', () => {
  const r = calculate('100, 15, 5');
  assert.equal(r.remaining, 12.5); assert.equal(r.halfLivesElapsed, 3);
  const hl = calculate('100, 12.5, 15', 'Solve Half-Life (N0, N, time)');
  assert.ok(Math.abs(hl.halfLife - 5) < 1e-10);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
