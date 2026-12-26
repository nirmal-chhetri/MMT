const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('bond-yield-calc: exact math, modes, and boundary guards', () => {
  const par = calculate('1000, 5%, 1000, 10');
  assert.equal(par.currentYieldPct, 5); assert.ok(Math.abs(par.ytmPct - 5) < 1e-4);
  const disc = calculate('1000, 5%, 950, 10');
  assert.ok(disc.ytmPct > 5.5 && disc.ytmPct < 5.8);
  assert.throws(() => calculate('1000, 5%, 0, 10'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
