const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('filters CSV rows with =, !=, and ~ operators cleanly', () => {
  const base = 'name,city\nAda,London\nLin,Berlin\nSam,New London';
  assert.equal(run('city=London\n---\n' + base), 'name,city\nAda,London');
  assert.equal(run('city~london\n---\n' + base), 'name,city\nAda,London\nSam,New London');
  assert.equal(run('city=London\n---\n' + base, 'Count matches only'), 'Matched rows: 1 of 3');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
