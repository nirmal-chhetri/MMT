const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('grams-to-oz: converts exact unit ratios and formats output', () => {
  { const r = convert("28.349523125");
  assert.ok(Math.abs(r.values["oz"] - (1)) < 0.000001, 'expected oz ≈ 1, got ' + r.values["oz"]);
  }
  { const r = convert("1000 g");
  assert.ok(Math.abs(r.values["kg"] - (1)) < 0.000001, 'expected kg ≈ 1, got ' + r.values["kg"]);
  assert.ok(Math.abs(r.values["oz"] - (35.27396194958041)) < 0.000001, 'expected oz ≈ 35.27396194958041, got ' + r.values["oz"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('grams-to-oz: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
