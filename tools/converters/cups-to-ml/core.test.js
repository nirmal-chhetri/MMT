const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('cups-to-ml: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["mL"] - (236.5882365)) < 0.000001, 'expected mL ≈ 236.5882365, got ' + r.values["mL"]);
  assert.ok(Math.abs(r.values["floz"] - (8)) < 0.000001, 'expected floz ≈ 8, got ' + r.values["floz"]);
  assert.ok(Math.abs(r.values["tbsp"] - (16)) < 0.000001, 'expected tbsp ≈ 16, got ' + r.values["tbsp"]);
  assert.ok(Math.abs(r.values["tsp"] - (48)) < 0.000001, 'expected tsp ≈ 48, got ' + r.values["tsp"]);
  }
  { const r = convert("250 mL");
  assert.ok(Math.abs(r.values["mCup"] - (1)) < 0.000001, 'expected mCup ≈ 1, got ' + r.values["mCup"]);
  assert.ok(Math.abs(r.values["L"] - (0.25)) < 0.000001, 'expected L ≈ 0.25, got ' + r.values["L"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('cups-to-ml: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
