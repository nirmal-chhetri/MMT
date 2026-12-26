const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('kw-to-hp: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["hp"] - (1.3410220895950278)) < 1.3410220895950279e-9);
  const rev = convert('1', "hp → kW");
  assert.ok(Math.abs(rev.values["kW"] - (0.7456998715822702)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('kw-to-hp: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["hp"] - (-5 * 1.3410220895950278)) < 1.3410220895950279e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
