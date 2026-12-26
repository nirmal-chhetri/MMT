const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('alternates and pairs lines across two lists cleanly', () => {
  assert.equal(run('a\nb\n---\n1\n2', 'Alternate lines (A1, B1, A2, B2)'), 'a\n1\nb\n2');
  assert.equal(run('k1\nk2\n---\nv1\nv2', 'Pair with ": " (A1: B1)'), 'k1: v1\nk2: v2');
  assert.throws(() => run('no sep'), /line containing "---"/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
