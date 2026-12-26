const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts strings to slash and backslash path/case', () => {
  assert.equal(run('userAccountSettings'), 'user/account/settings');
  assert.equal(run('Docs Guide', 'Path/Case (preserve segments)'), 'Docs/Guide');
  assert.equal(run('a_b_c', 'Windows backslash (\\)'), 'a\\b\\c');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
