const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts CSS custom properties and flags undefined or unused var() tokens', () => {
  const out = run(':root{--a:1;--b:2} .x{width:var(--a);height:var(--c)}');
  assert.match(out, /not declared \(1\):\n  --c/);
  assert.match(out, /unreferenced \(1\):\n  --b/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
