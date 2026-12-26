const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('hp-to-watts: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["W"] - (745.6998715822702)) < 7.456998715822703e-7);
  const rev = convert('1', "W → hp");
  assert.ok(Math.abs(rev.values["hp"] - (0.0013410220895950279)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('hp-to-watts: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["W"] - (-5 * 745.6998715822702)) < 0.000007456998715822703);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
