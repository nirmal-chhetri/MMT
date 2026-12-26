const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('joules-to-cal: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["cal"] - (0.2390057361376673)) < 1e-9);
  const rev = convert('1', "cal → J");
  assert.ok(Math.abs(rev.values["J"] - (4.184)) < 4.1840000000000004e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('joules-to-cal: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["cal"] - (-5 * 0.2390057361376673)) < 1e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
