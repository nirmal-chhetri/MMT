const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped HTML ordered lists and reversed lists', () => {
  assert.equal(run('1. A\n2. <B>'), '<ol>\n  <li>A</li>\n  <li>&lt;B&gt;</li>\n</ol>');
  assert.ok(run('a', 'Reversed <ol reversed>').startsWith('<ol reversed>'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
