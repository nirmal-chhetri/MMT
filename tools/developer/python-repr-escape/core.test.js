const test = require('node:test');
const assert = require('node:assert/strict');
const { escapePython, MAX_INPUT_BYTES } = require('./core.js');
test('escapes Python single, double, and triple-quoted literals accurately', () => {
  assert.equal(escapePython("it's\nok", 'Single-quoted repr'), "'it\\'s\\nok'");
  assert.equal(escapePython('a"""b', 'Triple-quoted'), '"""a\\"\\"\\"b"""');
  assert.throws(() => escapePython('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
