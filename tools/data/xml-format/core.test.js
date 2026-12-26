const test = require('node:test');
const assert = require('node:assert/strict');
const { formatXml, MAX_INPUT_BYTES } = require('./core.js');

test('formats, minifies, and validates XML preserving PI, comments, CDATA, and self-closing tags', () => {
  const xml = '<?xml version="1.0"?><root><!-- hi --><item id="1">hello</item><raw><![CDATA[<x>&]]></raw><empty/></root>';
  const pretty = formatXml(xml, 'Format (2 spaces)');
  assert.ok(pretty.includes('  <!-- hi -->\n  <item id="1">hello</item>'));
  assert.ok(pretty.includes('<![CDATA[<x>&]]>'));
  assert.equal(formatXml(pretty, 'Minify'), xml);

  const summary = formatXml(xml, 'Validate');
  assert.match(summary, /Valid XML/);
  assert.match(summary, /Root element: <root>/);
  assert.match(summary, /Elements: 4/);
});

test('detects mismatched, unclosed, multi-root, duplicate-attribute, and deeply nested XML', () => {
  assert.throws(() => formatXml('<a><b></a></b>'), /Mismatched closing tag/);
  assert.throws(() => formatXml('<a><b>'), /Unclosed <b> tag/);
  assert.throws(() => formatXml('<a/><b/>'), /single root element/);
  assert.throws(() => formatXml('<a id="1" id="2"/>'), /Duplicate attribute/);
  assert.throws(() => formatXml('<a x=1/>'), /must be quoted/);
  assert.throws(() => formatXml('<a><!-- bad -- comment --></a>'), /Invalid "--"/);
  assert.throws(() => formatXml('<a><![CDATA[unclosed</a>'), /Unterminated CDATA/);

  const deep = '<a>'.repeat(70) + '</a>'.repeat(70);
  assert.throws(() => formatXml(deep), /64-level depth limit/);
});

test('enforces UTF-8 byte cap and type validation', () => {
  assert.throws(() => formatXml('<a>' + 'x'.repeat(MAX_INPUT_BYTES) + '</a>'), /400,000 byte limit/);
  assert.throws(() => formatXml(null), TypeError);
});
