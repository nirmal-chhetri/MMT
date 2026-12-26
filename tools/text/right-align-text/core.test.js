const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('right-aligns lines to longest line or fixed column width', () => {
  assert.equal(run('1\n100', 'Align to longest line'), '  1\n100');
  assert.equal(run('ab', 'Align to 40 columns'), ' '.repeat(38) + 'ab');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
