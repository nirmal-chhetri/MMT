const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc16, MAX_INPUT_BYTES } = require('./core.js');
test('matches RevEng CRC-16 check values on "123456789"', () => {
  const r = computeCrc16('123456789');
  assert.equal(r.ccittFalse, '0x29B1');
  assert.equal(r.xmodem, '0x31C3');
  assert.equal(r.kermit, '0x2189');
  assert.throws(() => computeCrc16('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
