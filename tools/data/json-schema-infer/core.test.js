const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('infers JSON Schema types, string formats, arrays, and required fields', () => {
  const s = JSON.parse(run('{"id":1,"email":"a@example.invalid","tags":["x"]}'));
  assert.equal(s.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(s.properties.id.type, 'integer');
  assert.equal(s.properties.email.format, 'email');
  assert.deepEqual(s.required, ['id', 'email', 'tags']);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
