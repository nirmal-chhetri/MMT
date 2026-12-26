const test = require('node:test');
const assert = require('node:assert/strict');
const { transformLines, MAX_INPUT_BYTES } = require('./core.js');

test('adds, pads, strips line numbers and wraps lines into quoted lists', () => {
  assert.equal(transformLines('a\nb', 'Add line numbers'), '1. a\n2. b');
  const ten = Array.from({ length: 10 }, (_, i) => 'x' + i).join('\n');
  assert.ok(transformLines(ten, 'Add padded numbers').startsWith('01. x0\n'));
  assert.equal(transformLines('1. alpha\n02) beta\n3: gamma', 'Strip line numbers'), 'alpha\nbeta\ngamma');
  assert.equal(transformLines('one\n"two"\n\nthree', 'Double-quoted CSV list'), '"one", "\\"two\\"", "three"');
  assert.equal(transformLines("it's\nok", 'Single-quoted SQL list'), "'it''s', 'ok'");
});

test('preserves CRLF and enforces byte limits', () => {
  assert.equal(transformLines('a\r\nb', 'Add line numbers'), '1. a\r\n2. b');
  assert.throws(() => transformLines('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => transformLines(null), TypeError);
});
