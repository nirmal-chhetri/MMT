const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('recursively strips null and empty values from JSON safely', () => {
  assert.deepEqual(JSON.parse(run('{"a":1,"b":null,"c":[1,null]}')), { a: 1, c: [1] });
  assert.deepEqual(JSON.parse(run('{"a":1,"e":"","o":{"x":null}}', 'Strip nulls, empty strings & empty containers')), { a: 1 });
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
