const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('tip-split-tax: exact math, modes, and boundary guards', () => {
  const pre = calculate('100, 10%, 20%, 4');
  assert.equal(pre.tax, 10); assert.equal(pre.tip, 20); assert.equal(pre.grandTotal, 130); assert.equal(pre.perPerson, 32.5);
  const post = calculate('100, 10%, 20%, 4', 'Tip on Post-Tax Total');
  assert.equal(post.tip, 22); assert.equal(post.grandTotal, 132);
  assert.equal(Object.is(calculate('-0, 8%, 20%, 2').grandTotal, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
