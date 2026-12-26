const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('truncates long lines cleanly by Unicode code points', () => {
  const s = 'a'.repeat(50);
  assert.equal(run(s, 'Max 40 chars (with …)').length, 40);
  assert.ok(run(s, 'Max 40 chars (with …)').endsWith('…'));
  assert.equal(run('a'.repeat(90), 'Max 80 chars (hard cut)'), 'a'.repeat(80));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
