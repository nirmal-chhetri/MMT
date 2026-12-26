const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('stone-to-lbs: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["lb"] - (14)) < 1.4000000000000001e-8);
  const rev = convert('1', "lb → st");
  assert.ok(Math.abs(rev.values["st"] - (0.07142857142857142)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('stone-to-lbs: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
