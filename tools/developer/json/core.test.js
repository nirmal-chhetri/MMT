const test = require('node:test');
const assert = require('node:assert/strict');
const { formatJson, maxInputBytes, panelConfig } = require('./core.js');

test('json: preserves string escapes, duplicate keys, and number precision', () => {
  const json = '{"n":9007199254740993,"n":1.23e-8,"s":"{ \\"a:b\\", [] }","a":[true,null,{}]}';
  const pretty = formatJson(json, 'Indent with 4 spaces');
  assert.match(pretty, /\n    "n": 9007199254740993/);
  assert.equal(formatJson(pretty, 'Minify'), json);
  assert.match(panelConfig.run(panelConfig.sample, 'Indent with 2 spaces'), /\n  "tool": "MMT"/);
});

test('json: rejects invalid syntax, excessive nesting, and oversized input', () => {
  assert.throws(() => formatJson('[1,]', 'Minify'), /Invalid JSON/);
  assert.throws(() => formatJson('['.repeat(101) + ']'.repeat(101)), /nesting/);

  const huge = '"' + 'a'.repeat(maxInputBytes - 1) + '"';
  assert.throws(() => formatJson(huge, 'Minify'), /400,000 bytes/);
});
