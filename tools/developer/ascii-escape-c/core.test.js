const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeCString, MAX_INPUT_BYTES } = require('./core.js');
test('escapes C control chars, quotes, backslashes, and non-ASCII code points', () => {
  assert.equal(escapeCString('a\nb"c\\'), '"a\\nb\\"c\\\\"');
  assert.equal(escapeCString('é'), '"\\xe9"');
  assert.throws(() => escapeCString('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
