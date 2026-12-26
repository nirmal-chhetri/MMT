const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts snake, kebab, and spaced phrases to PascalCase', () => {
  assert.equal(run('user_profile_card\nhttp-status'), 'UserProfileCard\nHttpStatus');
  assert.equal(run('hello\nworld', 'PascalCase (single identifier)'), 'HelloWorld');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
