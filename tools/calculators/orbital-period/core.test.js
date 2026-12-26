const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('orbital-period: exact math, modes, and boundary guards', () => {
  const iss = calculate('400', 'Earth Altitude (km) Only');
  assert.ok(iss.periodMin > 92 && iss.periodMin < 93);
  const r = calculate('6771000, 5.9722e24');
  assert.ok(Math.abs(r.periodMin - iss.periodMin) < 1e-6);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
