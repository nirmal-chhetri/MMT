const test = require('node:test');
const assert = require('node:assert/strict');
const { generateCuid2 } = require('./core.js');
test('generates lowercase letter-prefixed base36 CSPRNG IDs', () => {
  const ids = generateCuid2('24, 5', 'Lines').split('\n');
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 5);
  for (const id of ids) assert.match(id, /^[a-z][0-9a-z]{23}$/);
});
test('rejects invalid length and count bounds', () => {
  assert.throws(() => generateCuid2('4, 1'), /between 8 and 64/);
  assert.throws(() => generateCuid2('24, 51'), /between 1 and 50/);
});
