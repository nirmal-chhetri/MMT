const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('removes whitespace-only or strictly empty lines', () => {
  assert.equal(run('a\n  \n\nb'), 'a\nb');
  assert.equal(run('a\n  \n\nb', 'Remove strictly empty lines only'), 'a\n  \nb');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
