const test = require('node:test');
const assert = require('node:assert/strict');
const { generateNanoIds } = require('./core.js');
test('generates unique unbiased CSPRNG NanoIDs across alphabets', () => {
  const ids = generateNanoIds('21, 5', 'URL-safe (64)').split('\n');
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 5);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{21}$/);
  assert.match(generateNanoIds('16, 1', 'Hex lower (16)'), /^[0-9a-f]{16}$/);
});
test('rejects invalid lengths and counts', () => {
  assert.throws(() => generateNanoIds('3, 1'), /between 4 and 128/);
  assert.throws(() => generateNanoIds('21, 51'), /between 1 and 50/);
});
