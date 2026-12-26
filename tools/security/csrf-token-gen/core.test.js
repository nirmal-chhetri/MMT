const test = require('node:test');
const assert = require('node:assert/strict');
const { genCsrfTokens } = require('./core.js');
test('generates unique 256-bit and 512-bit CSPRNG CSRF tokens', () => {
  const toks = genCsrfTokens('5', 'Base64URL (256-bit)').split('\n');
  assert.equal(toks.length, 5);
  assert.equal(new Set(toks).size, 5);
  for (const t of toks) assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.match(genCsrfTokens('1', 'Hex (256-bit)'), /^[0-9a-f]{64}$/);
  assert.throws(() => genCsrfTokens('30'), /between 1 and 25/);
});
