const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts img src URLs and flags missing alt attributes cleanly', () => {
  const out = run('<img src="/a.png" alt="Hi"><img src="/b.png">');
  assert.match(out, /alt: "Hi"/);
  assert.match(out, /alt: MISSING/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
