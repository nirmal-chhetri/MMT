const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeUtf16, escapeEs6, unescapeString, transformEscape, MAX_INPUT_BYTES } = require('./core.js');

test('escapes and unescapes JSON UTF-16 surrogate pairs, ES6 code points, and control chars', () => {
  const src = 'Hi\n\t"Café" 😀';
  const jsonEsc = escapeUtf16(src);
  assert.equal(jsonEsc, 'Hi\\n\\t\\"Caf\\u00E9\\" \\uD83D\\uDE00');
  assert.equal(unescapeString(jsonEsc), src);

  const es6Esc = escapeEs6(src);
  assert.equal(es6Esc, 'Hi\\n\\t\\"Caf\\u{E9}\\" \\u{1F600}');
  assert.equal(unescapeString(es6Esc), src);

  assert.equal(transformEscape('\\x41\\u0042\\u{1F680}', 'Unescape'), 'AB🚀');
});

test('rejects invalid escape sequences, out-of-range code points, and oversized input', () => {
  assert.throws(() => unescapeString('abc\\'), /Trailing backslash/);
  assert.throws(() => unescapeString('\\u12Z4'), /Invalid Unicode escape/);
  assert.throws(() => unescapeString('\\u{110000}'), /exceeds U\+10FFFF/);
  assert.throws(() => unescapeString('\\u{abc'), /Unterminated/);
  assert.throws(() => unescapeString('\\xGG'), /Invalid hex escape/);
  assert.throws(() => escapeUtf16('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => escapeUtf16(123), TypeError);
});
