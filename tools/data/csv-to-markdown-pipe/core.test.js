const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts CSV into escaped GFM Markdown pipe tables', () => {
  const md = run('a,b\n"x|y",2', 'Compact Markdown table');
  assert.equal(md, '| a | b |\n| --- | --- |\n| x\\|y | 2 |');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
