const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('density-converter: converts exact unit ratios and formats output', () => {
  { const r = convert("1 g/cm3");
  assert.ok(Math.abs(r.values["kgm3"] - (1000)) < 0.000001, 'expected kgm3 ≈ 1000, got ' + r.values["kgm3"]);
  assert.ok(Math.abs(r.values["kgL"] - (1)) < 0.000001, 'expected kgL ≈ 1, got ' + r.values["kgL"]);
  assert.ok(Math.abs(r.values["lbft3"] - (62.42796057614462)) < 0.000001, 'expected lbft3 ≈ 62.42796057614462, got ' + r.values["lbft3"]);
  }
  { const r = convert("1000 kg/m3");
  assert.ok(Math.abs(r.values["gcm3"] - (1)) < 0.000001, 'expected gcm3 ≈ 1, got ' + r.values["gcm3"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('density-converter: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
