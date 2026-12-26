const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('flattens JSON objects into UPPER_SNAKE .env lines', () => {
  assert.equal(run('{"db":{"port":5432,"name":"my db"}}'), 'DB_PORT=5432\nDB_NAME="my db"');
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
