const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts identifiers and env keys to CONSTANT_CASE', () => {
  assert.equal(run('maxRetryCount\napi-base-url'), 'MAX_RETRY_COUNT\nAPI_BASE_URL');
  assert.equal(run('dbHost = localhost', 'Env assignment (KEY=value)'), 'DB_HOST=localhost');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
