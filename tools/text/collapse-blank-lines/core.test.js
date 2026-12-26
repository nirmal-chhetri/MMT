const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('collapses excessive blank lines down to 1 or 2 blank lines', () => {
  assert.equal(run('a\n\n\n\nb', 'Max 1 blank line'), 'a\n\nb');
  assert.equal(run('a\n\n\n\nb', 'Max 2 blank lines'), 'a\n\n\nb');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
