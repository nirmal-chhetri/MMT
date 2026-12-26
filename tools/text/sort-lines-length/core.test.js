const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts lines by code-point length ascending and descending', () => {
  assert.equal(run('pear\na\nfig', 'Shortest first'), 'a\nfig\npear');
  assert.equal(run('pear\na\nfig', 'Longest first'), 'pear\nfig\na');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
