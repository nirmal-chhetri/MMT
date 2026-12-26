const test = require('node:test');
const assert = require('node:assert/strict');
const { toHexDump, fromHexDump, MAX_INPUT_BYTES } = require('./core.js');
test('formats canonical 16-byte hex dumps and round-trips back to UTF-8 text', () => {
  const sample = 'Hello, MMT! 🌍';
  const dump = toHexDump(sample);
  assert.match(dump, /^00000000  48 65 6c 6c 6f 2c 20 4d  4d 54 21/);
  assert.equal(fromHexDump(dump), sample);
  assert.equal(fromHexDump('4d 4d 54'), 'MMT');
});
test('rejects odd hex lengths, invalid UTF-8 bytes, and oversized inputs', () => {
  assert.throws(() => fromHexDump('abc'), /valid hex bytes/);
  assert.throws(() => fromHexDump('ff fe'), /valid UTF-8/);
  assert.throws(() => toHexDump('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
