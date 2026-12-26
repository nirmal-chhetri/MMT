const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('slices first N (head) and last N (tail) lines accurately', () => {
  assert.equal(run('2\n---\na\nb\nc\nd', 'First N lines (head)'), 'a\nb');
  assert.equal(run('2\n---\na\nb\nc\nd', 'Last N lines (tail)'), 'c\nd');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
