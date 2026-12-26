const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('inductor-reactance solves X_L, L, and f accurately', () => {
  const r = calculate('1000, 10');
  assert.ok(Math.abs(r.reactanceOhm - 20 * Math.PI) < 1e-9);

  const l = calculate('1000, ' + (20 * Math.PI), 'Solve L in mH (freq Hz, X_L Ω)');
  assert.ok(Math.abs(l.inductanceMh - 10) < 1e-9);

  const f = calculate((20 * Math.PI) + ', 10', 'Solve Freq in Hz (X_L Ω, L mH)');
  assert.ok(Math.abs(f.freqHz - 1000) < 1e-6);
  assert.match(format('1000, 10'), /Reactance \(X_L\)\s+: 62\.831853 Ω/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
