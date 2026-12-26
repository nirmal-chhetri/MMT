const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts lines by signed decimal numbers ascending and descending', () => {
  assert.equal(run('10\n-2\n3.5\n2', 'Ascending (smallest first)'), '-2\n2\n3.5\n10');
  assert.equal(run('10\n2\n30', 'Descending (largest first)'), '30\n10\n2');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
