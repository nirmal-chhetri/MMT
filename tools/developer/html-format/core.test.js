const test = require('node:test');
const assert = require('node:assert/strict');
const { formatHtml, MAX_INPUT_BYTES } = require('./core.js');

test('formats and minifies HTML preserving void tags, comments, doctype, and raw pre/script blocks', () => {
  const src = '<!doctype html><div><!-- note --><img src="x.png" alt=""><p>Hi</p><pre>  a\n  b</pre></div>';
  const pretty = formatHtml(src, 'Format (2 spaces)');
  assert.ok(pretty.includes('<!doctype html>\n<div>\n  <!-- note -->\n  <img src="x.png" alt="">\n  <p>Hi</p>\n  <pre>  a\n  b</pre>\n</div>'));
  assert.equal(formatHtml(src, 'Minify'), '<!doctype html><div><img src="x.png" alt=""><p>Hi</p><pre>  a\n  b</pre></div>');
});

test('enforces nesting depth, unclosed tag/comment checks, and byte limits without DOMParser', () => {
  assert.throws(() => formatHtml('<div><!-- unclosed'), /Unterminated HTML comment/);
  assert.throws(() => formatHtml('<div class="x"'), /Unclosed "<" tag/);
  assert.throws(() => formatHtml('<div>'.repeat(70) + '</div>'.repeat(70)), /64-level depth limit/);
  assert.throws(() => formatHtml('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => formatHtml(123), TypeError);
});
