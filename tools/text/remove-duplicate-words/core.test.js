const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('deduplicates consecutive and global repeated words', () => {
  assert.equal(run('The the cat sat sat'), 'The cat sat');
  assert.equal(run('Apple banana apple', 'Unique words (case-insensitive)'), 'Apple banana');
  assert.equal(run('Apple banana apple', 'Unique words (case-sensitive)'), 'Apple banana apple');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
