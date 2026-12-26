const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts and deduplicates lines cleanly', () => {
  assert.equal(run('b\nA\na\nc'), 'A\nb\nc');
  assert.equal(run('b\nA\na', 'Sort A–Z + dedupe (case-sensitive)'), 'A\na\nb');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
