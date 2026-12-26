const test = require('node:test');
const assert = require('node:assert/strict');
const { computeCrc8, MAX_INPUT_BYTES } = require('./core.js');
test('matches RevEng CRC-8 check values on "123456789"', () => {
  const r = computeCrc8('123456789');
  assert.equal(r.smbus, '0xF4');
  assert.equal(r.maximDow, '0xA1');
  assert.equal(r.autosar, '0xDF');
  assert.throws(() => computeCrc8('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
