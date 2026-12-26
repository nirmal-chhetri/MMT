const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('nm-to-inlb: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["inlb"] - (8.850745791327185)) < 8.850745791327186e-9);
  const rev = convert('1', "in·lb → N·m");
  assert.ok(Math.abs(rev.values["Nm"] - (0.1129848290276167)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('nm-to-inlb: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["inlb"] - (-5 * 8.850745791327185)) < 8.850745791327185e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
