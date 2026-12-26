const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes accurate fluid CSS clamp() in REM and PX', () => {
  const rem = run('16, 32, 320, 1280', 'REM output (16px root)');
  assert.ok(rem.includes('clamp(1rem,'));
  assert.ok(rem.includes('2rem)'));
  assert.ok(run('16, 32, 320, 1280', 'CSS variable snippet').includes('--fluid-size: clamp('));
  assert.throws(() => run('16, 32, 1280, 320'), /greater than minViewportPx/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
