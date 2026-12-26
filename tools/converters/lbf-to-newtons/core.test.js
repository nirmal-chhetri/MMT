const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('lbf-to-newtons: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["N"] - (4.4482216152605)) < 4.4482216152605e-9);
  const rev = convert('1', "N → lbf");
  assert.ok(Math.abs(rev.values["lbf"] - (0.2248089430997105)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('lbf-to-newtons: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["N"] - (-5 * 4.4482216152605)) < 4.4482216152605006e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
