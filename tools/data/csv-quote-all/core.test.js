const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('quotes all CSV cells, non-numeric cells, or minimizes quotes cleanly', () => {
  assert.equal(run('a,1\n"b",2', 'Quote every field'), '"a","1"\n"b","2"');
  assert.equal(run('"a","1"', 'Minimal quoting (only when needed)'), 'a,1');
  assert.equal(run('a,1', 'Quote non-numeric fields only'), '"a",1');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
