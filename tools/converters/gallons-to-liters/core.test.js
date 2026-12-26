const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('gallons-to-liters: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["L"] - (3.785411784)) < 0.000001, 'expected L ≈ 3.785411784, got ' + r.values["L"]);
  assert.ok(Math.abs(r.values["qt"] - (4)) < 0.000001, 'expected qt ≈ 4, got ' + r.values["qt"]);
  assert.ok(Math.abs(r.values["pt"] - (8)) < 0.000001, 'expected pt ≈ 8, got ' + r.values["pt"]);
  assert.ok(Math.abs(r.values["floz"] - (128)) < 0.000001, 'expected floz ≈ 128, got ' + r.values["floz"]);
  }
  { const r = convert("1 uk gal");
  assert.ok(Math.abs(r.values["L"] - (4.54609)) < 0.000001, 'expected L ≈ 4.54609, got ' + r.values["L"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('gallons-to-liters: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
