const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanWhitespace, MAX_INPUT_BYTES } = require('./core.js');

test('trims lines, collapses spaces, removes blank lines, flattens, and converts tabs', () => {
  const sample = '  alpha   beta  \n\n\tgamma\tdelta  \n   \n  omega ';
  assert.equal(cleanWhitespace(sample, 'Trim lines'), 'alpha   beta\n\ngamma\tdelta\n\nomega');
  assert.equal(cleanWhitespace(sample, 'Collapse spaces'), 'alpha beta\n\ngamma delta\n\nomega');
  assert.equal(cleanWhitespace(sample, 'Remove blank lines'), '  alpha   beta  \n\tgamma\tdelta  \n  omega ');
  assert.equal(cleanWhitespace(sample, 'Single line'), 'alpha beta gamma delta omega');
  assert.equal(cleanWhitespace('\ta\n\t\tb', 'Tabs to 2 spaces'), '  a\n    b');
  assert.equal(cleanWhitespace('\ta', 'Tabs to 4 spaces'), '    a');
});

test('preserves CRLF line endings cleanly and enforces limits', () => {
  assert.equal(cleanWhitespace('  one  \r\n  two  \r\n', 'Trim lines'), 'one\r\ntwo\r\n');
  assert.equal(cleanWhitespace('a\r\n   \r\nb', 'Remove blank lines'), 'a\r\nb');
  assert.throws(() => cleanWhitespace('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => cleanWhitespace(42), TypeError);
});
