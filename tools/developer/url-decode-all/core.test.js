const test = require('node:test');
const assert = require('node:assert/strict');
const { urlDecodeAll, MAX_INPUT_BYTES } = require('./core.js');
test('unwraps double-encoded percent strings and rejects malformed escapes', () => {
  const r = urlDecodeAll('hello%2520world%2521');
  assert.equal(r.decoded, 'hello world!');
  assert.equal(r.passes, 2);
  assert.throws(() => urlDecodeAll('%ZZ'), /Malformed/);
  assert.throws(() => urlDecodeAll('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
