const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts leading spaces into tabs preserving remainder spaces', () => {
  assert.equal(run('    a\n   b', '2 spaces -> 1 tab (leading)'), '\t\ta\n\t b');
  assert.equal(run('    a', '4 spaces -> 1 tab (leading)'), '\ta');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
