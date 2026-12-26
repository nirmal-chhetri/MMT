const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('bitrate-converter: converts exact unit ratios and formats output', () => {
  { const r = convert("100 Mbps");
  assert.ok(Math.abs(r.values["MBps"] - (12.5)) < 0.000001, 'expected MBps ≈ 12.5, got ' + r.values["MBps"]);
  assert.ok(Math.abs(r.values["Gbps"] - (0.1)) < 0.000001, 'expected Gbps ≈ 0.1, got ' + r.values["Gbps"]);
  assert.ok(Math.abs(r.values["kbps"] - (100000)) < 0.000001, 'expected kbps ≈ 100000, got ' + r.values["kbps"]);
  }
  { const r = convert("1 MB/s");
  assert.ok(Math.abs(r.values["Mbps"] - (8)) < 0.000001, 'expected Mbps ≈ 8, got ' + r.values["Mbps"]);
  assert.ok(Math.abs(r.values["KBps"] - (1000)) < 0.000001, 'expected KBps ≈ 1000, got ' + r.values["KBps"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('bitrate-converter: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
