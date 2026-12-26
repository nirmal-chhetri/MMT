const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('rule-of-70: exact math, modes, and boundary guards', () => {
  const r = calculate('3.5%');
  assert.equal(r.rule70Years, 20);
  const rev = calculate('10', 'Years → Required Rate %');
  assert.equal(rev.rule70Rate, 7);
  assert.throws(() => calculate('0'), /greater than 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
