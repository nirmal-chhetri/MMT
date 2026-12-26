const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ph-poh-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('3');
  assert.equal(r.poh, 11); assert.ok(Math.abs(r.hConc - 1e-3) < 1e-12); assert.equal(r.nature, 'Acidic');
  assert.ok(Math.abs(calculate('1e-7', 'From [H+] (mol/L)').ph - 7) < 1e-12);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
