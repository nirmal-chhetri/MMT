const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes line length stats and flags lines over 80 chars', () => {
  const out = run('ab\nabcd\n' + 'x'.repeat(85));
  assert.match(out, /Min \/ Max:\s+2 \/ 85/);
  assert.match(out, /Over 80 chars: 1/);
  assert.match(run('a\n' + 'x'.repeat(81), 'Lines exceeding 80 chars'), /L2 \(81 chars\)/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
