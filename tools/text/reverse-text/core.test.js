const test = require('node:test');
const assert = require('node:assert/strict');
const { reverseText, MAX_INPUT_BYTES } = require('./core.js');

test('reverses Unicode surrogate pairs safely across all four modes', () => {
  assert.equal(reverseText('Hi 🚀!', 'Reverse characters'), '!🚀 iH');
  assert.equal(reverseText('one two three\nfour five', 'Reverse words'), 'three two one\nfive four');
  assert.equal(reverseText('first\nsecond\nthird', 'Reverse lines'), 'third\nsecond\nfirst');
  assert.equal(reverseText('ab🚀\ncd', 'Reverse each line'), '🚀ba\ndc');
  assert.equal(reverseText('a\r\nb', 'Reverse lines'), 'b\r\na');
});

test('enforces byte limits and type safety', () => {
  assert.throws(() => reverseText('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => reverseText(null), TypeError);
});
