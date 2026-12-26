const test = require('node:test');
const assert = require('node:assert/strict');
const { findAndReplace, MAX_INPUT_BYTES } = require('./core.js');

test('replaces matches literally with case-sensitive and whole-word options', () => {
  const src = 'Cat catalog cat CAT';
  assert.deepEqual(findAndReplace(src, 'cat', 'dog'), { output: 'dog dogalog dog dog', count: 4 });
  assert.deepEqual(findAndReplace(src, 'cat', 'dog', { caseSensitive: true }), { output: 'Cat dogalog dog CAT', count: 2 });
  assert.deepEqual(findAndReplace(src, 'cat', 'dog', { wholeWord: true }), { output: 'dog catalog dog dog', count: 3 });
  // Replacement with $& must be treated literally
  assert.deepEqual(findAndReplace('a+b', 'a+b', '$&$1'), { output: '$&$1', count: 1 });
});

test('handles empty search, output cap, and byte limits safely', () => {
  assert.deepEqual(findAndReplace('hello', '', 'x'), { output: 'hello', count: 0 });
  assert.throws(() => findAndReplace('a'.repeat(50000), 'a', 'x'.repeat(100)), /1,000,000 character limit/);
  assert.throws(() => findAndReplace('a'.repeat(MAX_INPUT_BYTES + 1), 'a', 'b'), /400,000 byte limit/);
  assert.throws(() => findAndReplace(null, 'a', 'b'), TypeError);
});
