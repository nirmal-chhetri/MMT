const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts CSV rows ascending and descending numerically and alphabetically', () => {
  const src = 'score\n---\nname,score\nA,100\nB,20\nC,3';
  assert.equal(run(src, 'Ascending (numeric-aware)'), 'name,score\nC,3\nB,20\nA,100');
  assert.equal(run(src, 'Descending (numeric-aware)'), 'name,score\nA,100\nB,20\nC,3');
  assert.throws(() => run('missing\n---\na,b\n1,2'), /not found/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
