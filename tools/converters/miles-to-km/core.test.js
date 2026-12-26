const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('miles-to-km: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["km"] - (1.609344)) < 0.000001, 'expected km ≈ 1.609344, got ' + r.values["km"]);
  assert.ok(Math.abs(r.values["ft"] - (5280)) < 0.000001, 'expected ft ≈ 5280, got ' + r.values["ft"]);
  assert.ok(Math.abs(r.values["yd"] - (1760)) < 0.000001, 'expected yd ≈ 1760, got ' + r.values["yd"]);
  }
  { const r = convert("10 km");
  assert.ok(Math.abs(r.values["mi"] - (6.2137119223733395)) < 0.000001, 'expected mi ≈ 6.2137119223733395, got ' + r.values["mi"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('miles-to-km: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
