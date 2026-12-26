const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('kwh-to-joules: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["J"] - (3600000)) < 0.000001, 'expected J ≈ 3600000, got ' + r.values["J"]);
  assert.ok(Math.abs(r.values["MJ"] - (3.6)) < 0.000001, 'expected MJ ≈ 3.6, got ' + r.values["MJ"]);
  assert.ok(Math.abs(r.values["Wh"] - (1000)) < 0.000001, 'expected Wh ≈ 1000, got ' + r.values["Wh"]);
  }
  { const r = convert("3.6 MJ");
  assert.ok(Math.abs(r.values["kWh"] - (1)) < 0.000001, 'expected kWh ≈ 1, got ' + r.values["kWh"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('kwh-to-joules: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(convert('-5').values["kWh"] === -5);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
