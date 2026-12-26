const test = require('node:test');
const assert = require('node:assert/strict');
const { formatGraphql, MAX_INPUT_BYTES } = require('./core.js');
test('pretty-prints and minifies GraphQL queries cleanly', () => {
  const pretty = formatGraphql('query Q{user{id name}}', 'Prettify');
  assert.match(pretty, /\{\n  user \{\n    id\n    name\n  \}\n\}/);
  assert.equal(formatGraphql(pretty, 'Minify'), 'query Q{user{id name}}');
  assert.throws(() => formatGraphql('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
