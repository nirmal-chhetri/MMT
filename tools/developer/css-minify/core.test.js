const test = require('node:test');
const assert = require('node:assert/strict');
const { formatCss, MAX_INPUT_BYTES } = require('./core.js');

test('formats and minifies CSS while preserving strings and comments', () => {
  const src = '/* header */ .a, .b { color: red; content: "x ; y { z }"; }';
  const pretty = formatCss(src, 'Format (2 spaces)');
  assert.ok(pretty.includes('/* header */'));
  assert.ok(pretty.includes('  color: red;'));
  assert.ok(pretty.includes('content: "x ; y { z }";'));

  const min = formatCss(src, 'Minify');
  assert.equal(min, '.a,.b{color:red;content:"x ; y { z }"}');
});

test('handles media queries, 4-space indent, errors, and byte limits', () => {
  const f4 = formatCss('@media (min-width: 48rem) { .x { margin: 0 auto; } }', 'Format (4 spaces)');
  assert.ok(f4.includes('        margin: 0 auto;'));
  assert.throws(() => formatCss('body { /* unclosed'), /Unterminated CSS comment/);
  assert.throws(() => formatCss('a { content: "oops }'), /Unterminated CSS string/);
  assert.throws(() => formatCss('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => formatCss(null), TypeError);
});
