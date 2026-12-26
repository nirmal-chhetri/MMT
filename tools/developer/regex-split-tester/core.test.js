const test = require('node:test');
const assert = require('node:assert/strict');
const { splitWithRegex, MAX_INPUT_BYTES } = require('./core.js');
test('splits strings using custom regex delimiters', () => {
  assert.deepEqual(splitWithRegex('/[,;]+/\na,b;c').parts, ['a','b','c']);
  assert.throws(() => splitWithRegex('no-regex'), /Line 1/);
  assert.throws(() => splitWithRegex('/,/\n' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});
