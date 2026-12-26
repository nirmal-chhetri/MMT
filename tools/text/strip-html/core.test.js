const test = require('node:test');
const assert = require('node:assert/strict');
const { stripHtml, MAX_INPUT_BYTES } = require('./core.js');

test('strips tags, script/style subtrees, and comments while decoding entities without DOMParser', () => {
  const html = '<div><!-- secret --><style>body{display:none}</style><script>if(a<b)alert(1)</script><h1>Hello &amp; Welcome</h1><p>Line 1<br>Line 2 &#128640;</p></div>';
  const out = stripHtml(html, 'Plain text (preserve paragraphs)');
  assert.ok(!out.includes('secret'));
  assert.ok(!out.includes('alert'));
  assert.ok(!out.includes('display:none'));
  assert.equal(out, 'Hello & Welcome\n\nLine 1\nLine 2 🚀');
  assert.equal(stripHtml(html, 'Single line'), 'Hello & Welcome Line 1 Line 2 🚀');
});

test('handles unclosed tags, malformed attributes, and byte limits safely', () => {
  assert.equal(stripHtml('<p title="a > b">Keep</p>'), 'Keep');
  assert.equal(stripHtml('<script>unclosed'), '');
  assert.throws(() => stripHtml('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => stripHtml(null), TypeError);
});
