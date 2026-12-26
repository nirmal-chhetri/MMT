const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('escape-velocity: exact math, modes, and boundary guards', () => {
  const earth = calculate('5.9722e24, 6371000');
  assert.ok(earth.escapeVelocityKms > 11.15 && earth.escapeVelocityKms < 11.22);
  assert.throws(() => calculate('0, 6371000'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
