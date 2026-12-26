const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('compares two lists into shared, A-only, and B-only buckets', () => {
  const j = JSON.parse(run('Apple\nBanana\n---\nbanana\nDate', 'JSON summary'));
  assert.deepEqual(j, { both: ['Banana'], onlyA: ['Apple'], onlyB: ['Date'] });
  assert.throws(() => run('only one list'), /line containing "---"/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
