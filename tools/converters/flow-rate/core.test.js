const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('flow-rate: converts exact unit ratios and formats output', () => {
  { const r = convert("60 L/min");
  assert.ok(Math.abs(r.values["lps"] - (1)) < 0.000001, 'expected lps ≈ 1, got ' + r.values["lps"]);
  assert.ok(Math.abs(r.values["m3h"] - (3.6)) < 0.000001, 'expected m3h ≈ 3.6, got ' + r.values["m3h"]);
  }
  { const r = convert("1 gpm");
  assert.ok(Math.abs(r.values["lpm"] - (3.785411784)) < 0.000001, 'expected lpm ≈ 3.785411784, got ' + r.values["lpm"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('flow-rate: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
