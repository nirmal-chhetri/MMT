const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('watts-to-hp: converts exact unit ratios and formats output', () => {
  { const r = convert("1 hp");
  assert.ok(Math.abs(r.values["W"] - (745.6998715822702)) < 0.000001, 'expected W ≈ 745.6998715822702, got ' + r.values["W"]);
  }
  { const r = convert("1 ps");
  assert.ok(Math.abs(r.values["W"] - (735.49875)) < 0.000001, 'expected W ≈ 735.49875, got ' + r.values["W"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('watts-to-hp: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(convert('-5').values["W"] === -5);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
