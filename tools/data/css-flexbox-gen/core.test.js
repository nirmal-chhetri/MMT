const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates CSS Flexbox container rules for custom and preset layouts', () => {
  assert.ok(run('justify: space-between\ngap: 12px').includes('justify-content: space-between;'));
  assert.ok(run('', 'Center both axes').includes('align-items: center;'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
