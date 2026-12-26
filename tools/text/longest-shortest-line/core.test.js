const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('finds longest and shortest non-empty lines accurately', () => {
  assert.equal(run('hi\nlongest line\nmid', 'Longest line only'), 'longest line');
  assert.equal(run('hi\nlongest line\n\nmid', 'Shortest line only'), 'hi');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
