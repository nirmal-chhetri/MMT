const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts pipe-delimited tables to CSV/TSV and back', () => {
  assert.equal(run('a | b\n1,2 | 3'), 'a,b\n"1,2",3');
  assert.equal(run('a,b\n1,2', 'CSV to PSV'), 'a | b\n1 | 2');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
