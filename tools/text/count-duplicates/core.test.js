const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts line frequencies like uniq -c cleanly', () => {
  assert.equal(run('a\nb\na', 'CSV (count,line)'), 'count,line\n2,a\n1,b');
  assert.match(run('a\nb\na', 'Duplicates only (count > 1)'), /2  a/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
