const test = require('node:test');
const assert = require('node:assert/strict');
const { uuEncode, uuDecode, MAX_INPUT_BYTES } = require('./core.js');
test('matches POSIX UUencode format ("Cat" -> #0V%T) and round-trips UTF-8', () => {
  const cat = uuEncode('Cat');
  assert.match(cat, /^begin 644 data\.txt\n#0V%T\n`\nend$/);
  assert.equal(uuDecode(cat), 'Cat');
  const utf = 'Multi-line 🚀 ' + 'A'.repeat(100);
  assert.equal(uuDecode(uuEncode(utf)), utf);
});
test('rejects malformed blocks and oversized input', () => {
  assert.throws(() => uuDecode('no header'), /begin .*end/);
  assert.throws(() => uuEncode('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
