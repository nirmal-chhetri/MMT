const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('acres-to-hectares: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["ha"] - (0.40468564224)) < 0.000001, 'expected ha ≈ 0.40468564224, got ' + r.values["ha"]);
  assert.ok(Math.abs(r.values["ft2"] - (43560)) < 0.000001, 'expected ft2 ≈ 43560, got ' + r.values["ft2"]);
  }
  { const r = convert("640 acres");
  assert.ok(Math.abs(r.values["mi2"] - (1)) < 0.000001, 'expected mi2 ≈ 1, got ' + r.values["mi2"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('acres-to-hectares: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
