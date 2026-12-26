const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes keyword density excluding stop words and 2-word phrases', () => {
  const out = run('offline tools are fast offline tools');
  assert.match(out, /offline\s+2\s+\(33\.33%\)/);
  assert.match(run('offline tools stay offline tools', 'Top 2-word phrases'), /offline tools\s+2/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
