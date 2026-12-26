const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('tbsp-to-tsp: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["tsp"] - (3)) < 0.000001, 'expected tsp ≈ 3, got ' + r.values["tsp"]);
  assert.ok(Math.abs(r.values["floz"] - (0.5)) < 0.000001, 'expected floz ≈ 0.5, got ' + r.values["floz"]);
  assert.ok(Math.abs(r.values["cup"] - (0.0625)) < 0.000001, 'expected cup ≈ 0.0625, got ' + r.values["cup"]);
  }
  { const r = convert("16 tbsp");
  assert.ok(Math.abs(r.values["cup"] - (1)) < 0.000001, 'expected cup ≈ 1, got ' + r.values["cup"]);
  assert.ok(Math.abs(r.values["tsp"] - (48)) < 0.000001, 'expected tsp ≈ 48, got ' + r.values["tsp"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('tbsp-to-tsp: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
