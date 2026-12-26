const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('capacitor-reactance solves X_C, C, and f accurately', () => {
  const expectedXc = 1 / (2 * Math.PI * 1000 * 10e-6);
  const r = calculate('1000, 10');
  assert.ok(Math.abs(r.reactanceOhm - expectedXc) < 1e-9);

  const c = calculate('1000, ' + expectedXc, 'Solve C in µF (freq Hz, X_C Ω)');
  assert.ok(Math.abs(c.capacitanceUf - 10) < 1e-9);

  const f = calculate(expectedXc + ', 10', 'Solve Freq in Hz (X_C Ω, C µF)');
  assert.ok(Math.abs(f.freqHz - 1000) < 1e-6);
  assert.match(format('1000, 10'), /Reactance \(X_C\)\s+: 15\.915494 Ω/);
  assert.throws(() => calculate('1000, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
