const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts across camel, Pascal, snake, screaming snake, kebab, and dot cases', () => {
  assert.equal(run('HTTPResponseCode', 'snake_case'), 'http_response_code');
  assert.equal(run('user_account_id', 'camelCase'), 'userAccountId');
  assert.equal(run('max-retry-count', 'PascalCase'), 'MaxRetryCount');
  assert.equal(run('apiKey', 'SCREAMING_SNAKE_CASE'), 'API_KEY');
  assert.equal(run('foo_bar', 'kebab-case'), 'foo-bar');
  assert.equal(run('foo bar', 'dot.case'), 'foo.bar');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
