const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts code points, UTF-16 units, UTF-8 bytes, and emoji accurately', () => {
  const out = run('Hi 🚀');
  assert.match(out, /Characters \(code points\): 4/);
  assert.match(out, /UTF-16 code units:\s+5/);
  assert.match(out, /UTF-8 bytes:\s+7/);
  assert.match(run('a b', 'Compact summary'), /3 chars · 2 no-space/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
