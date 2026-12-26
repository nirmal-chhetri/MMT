const test = require('node:test');
const assert = require('node:assert/strict');
const { sortPackageJson, MAX_INPUT_BYTES } = require('./core.js');
test('orders top-level fields canonically and alphabetizes scripts & dependencies', () => {
  const out = JSON.parse(sortPackageJson('{"dependencies":{"z":"1","a":"2"},"scripts":{"test":"t","build":"b"},"version":"1.0.0","name":"app"}'));
  assert.deepEqual(Object.keys(out), ['name','version','scripts','dependencies']);
  assert.deepEqual(Object.keys(out.dependencies), ['a','z']);
  assert.deepEqual(Object.keys(out.scripts), ['build','test']);
});
test('rejects invalid JSON and oversized input', () => {
  assert.throws(() => sortPackageJson('{bad}'), /valid JSON/);
  assert.throws(() => sortPackageJson('[' + ']'), /JSON object/);
  assert.throws(() => sortPackageJson('{"a":"' + 'x'.repeat(MAX_INPUT_BYTES) + '"}'), /200,000 byte limit/);
});
