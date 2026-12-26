const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts JSON objects to INI sections and keys safely', () => {
  const ini = run('{"name":"mmt","db":{"host":"localhost","port":5432}}');
  assert.ok(ini.includes('name=mmt'));
  assert.ok(ini.includes('[db]\nhost=localhost\nport=5432'));
  assert.throws(() => run('[]'), /must be an object/);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
