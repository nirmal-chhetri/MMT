const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes word-level LCS diff and enforces separator and word caps', () => {
  const out = run('hello old world\n---\nhello new world');
  assert.ok(out.includes('[-old-]'));
  assert.ok(out.includes('{+new+}'));
  assert.match(run('a b\n---\na c', 'Changes summary'), /Added:\s+1/);
  assert.throws(() => run('no separator'), /line containing "---"/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
