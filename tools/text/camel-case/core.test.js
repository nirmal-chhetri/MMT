const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts snake, kebab, and acronyms cleanly to camelCase', () => {
  assert.equal(run('user_account_id\nHTTP-Response-Code'), 'userAccountId\nhttpResponseCode');
  assert.equal(run('Hello\nWorld', 'camelCase (single identifier)'), 'helloWorld');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
