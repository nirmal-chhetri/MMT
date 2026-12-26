const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('stair-stringer-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('108, 10');
  assert.equal(r.risers, 15); assert.equal(r.actualRiser, 7.2); assert.equal(r.totalRun, 140); assert.equal(r.ircCompliant, true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
