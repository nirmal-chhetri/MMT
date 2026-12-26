const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds HTML heading outline and flags skipped heading levels', () => {
  const out = run('<h1>Top</h1><h3>Jump</h3>');
  assert.match(out, /Skipped level: H1 -> H3/);
  assert.match(run('<h1>Top</h1><h2>Sub</h2>'), /0 skipped levels/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
