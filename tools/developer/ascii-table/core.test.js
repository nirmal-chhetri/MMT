const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupAscii, TABLE, MAX_INPUT_BYTES } = require('./core.js');
test('looks up ASCII entries by char, decimal, hex, control name, and category', () => {
  assert.equal(TABLE.length, 128);
  assert.equal(lookupAscii('A')[0].dec, 65);
  assert.equal(lookupAscii('0x41')[0].char, 'A');
  assert.equal(lookupAscii('10')[0].char, 'LF');
  assert.equal(lookupAscii('ESC')[0].dec, 27);
  assert.equal(lookupAscii('digit').length, 10);
});
test('rejects out-of-range codes and oversized queries', () => {
  assert.throws(() => lookupAscii('200'), /between 0 and 127/);
  assert.throws(() => lookupAscii('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
