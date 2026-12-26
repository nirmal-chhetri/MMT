const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('picks or omits keys across objects and arrays while blocking prototype keys', () => {
  assert.deepEqual(JSON.parse(run('id,name\n---\n{"id":1,"name":"Ada","token":"xyz"}')), { id: 1, name: 'Ada' });
  assert.deepEqual(JSON.parse(run('token\n---\n[{"id":1,"token":"xyz"}]', 'Omit keys (remove listed)')), [{ id: 1 }]);
  assert.throws(() => run('__proto__\n---\n{"a":1}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
