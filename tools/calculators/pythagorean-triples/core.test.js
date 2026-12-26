const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('pythagorean-triples: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 1');
  assert.equal(r.a, 3); assert.equal(r.b, 4); assert.equal(r.c, 5); assert.equal(r.primitive, true);
  const v = calculate('6, 8, 10', 'Verify Triple (a, b, c)');
  assert.equal(v.valid, true); assert.equal(v.primitive, false);
  assert.throws(() => calculate('2, 3'), /0 < n < m/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
