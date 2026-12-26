const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates single, layered, inset, and preset CSS box-shadow declarations', () => {
  const out = run('0 4 12 0 #00000022 inset');
  assert.ok(out.includes('inset 0 4px 12px 0 #00000022'));
  assert.ok(run('', 'Subtle card preset').startsWith('box-shadow:'));
  assert.throws(() => run('0 4'), /provide "x y blur spread color/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
