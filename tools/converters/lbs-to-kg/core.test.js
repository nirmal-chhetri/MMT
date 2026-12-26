const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('lbs-to-kg: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["kg"] - (0.45359237)) < 0.000001, 'expected kg ≈ 0.45359237, got ' + r.values["kg"]);
  assert.ok(Math.abs(r.values["oz"] - (16)) < 0.000001, 'expected oz ≈ 16, got ' + r.values["oz"]);
  assert.ok(Math.abs(r.values["g"] - (453.59237)) < 0.000001, 'expected g ≈ 453.59237, got ' + r.values["g"]);
  }
  { const r = convert("14 lb");
  assert.ok(Math.abs(r.values["st"] - (1)) < 0.000001, 'expected st ≈ 1, got ' + r.values["st"]);
  assert.ok(Math.abs(r.values["kg"] - (6.35029318)) < 0.000001, 'expected kg ≈ 6.35029318, got ' + r.values["kg"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('lbs-to-kg: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
