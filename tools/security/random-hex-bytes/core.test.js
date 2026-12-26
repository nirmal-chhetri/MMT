const test = require('node:test');
const assert = require('node:assert/strict');
const { generateRandomKeys, MAX_BYTES, MAX_COUNT } = require('./core.js');
test('generates CSPRNG bytes in Hex, Base64, Base64URL, and Uint8Array formats', () => {
  const hexLines = generateRandomKeys('32, 3', 'Hex (lower)').split('\n');
  assert.equal(hexLines.length, 3);
  for (const h of hexLines) assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(new Set(hexLines).size, 3);
  assert.match(generateRandomKeys('16', 'Hex (UPPER)'), /^[0-9A-F]{32}$/);
  assert.doesNotMatch(generateRandomKeys('24', 'Base64URL'), /[+/=]/);
  assert.match(generateRandomKeys('4', 'Uint8Array'), /^new Uint8Array\(\[\d+, \d+, \d+, \d+\]\)$/);
});
test('rejects out-of-range byte lengths and counts', () => {
  assert.throws(() => generateRandomKeys('0'), /between 1 and/);
  assert.throws(() => generateRandomKeys(String(MAX_BYTES + 1)), /between 1 and/);
  assert.throws(() => generateRandomKeys(`16, ${MAX_COUNT + 1}`), /between 1 and/);
});
