const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('expands tabs to fixed spaces or aligned column tab stops', () => {
  assert.equal(run('\ta\n\t\tb', '2 spaces per tab'), '  a\n    b');
  assert.equal(run('ab\tc', '8 spaces (column tab stops)'), 'ab      c');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
