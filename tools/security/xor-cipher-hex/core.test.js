const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES } = require('./core.js');
test('round-trips UTF-8 text through repeating-key XOR hex', () => {
  const hex = run('KEY\nHello, XOR!', 'Text → XOR Hex');
  assert.equal(run('KEY\n' + hex, 'XOR Hex → Text'), 'Hello, XOR!');
  assert.throws(() => run('only-one-line'), /Line 1: key/);
  assert.throws(() => run('K\n' + 'a'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});
