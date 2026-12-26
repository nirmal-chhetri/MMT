const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts decimals, integers, unique values, and sum stats', () => {
  assert.equal(run('a 10 b -2.5 c 10', 'All numbers'), '10\n-2.5\n10');
  assert.equal(run('a 10 b -2.5 c 10', 'Unique numbers'), '10\n-2.5');
  const stats = run('10, 20, 30', 'Sum & stats');
  assert.match(stats, /Sum:\s+60/);
  assert.match(stats, /Average:\s+20/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
