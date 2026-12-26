const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeObjectId, MAX_INPUT_BYTES } = require('./core.js');
test('decodes MongoDB ObjectId timestamp, random segment, and counter accurately', () => {
  const r = decodeObjectId('507f1f77bcf86cd799439011');
  assert.equal(r.unixSeconds, 0x507f1f77);
  assert.equal(r.isoUtc, '2012-10-17T21:13:27.000Z');
  assert.equal(r.randomValueHex, 'bcf86cd799');
  assert.equal(r.counter, 0x439011);
});
test('rejects invalid ObjectIds and oversized input', () => {
  assert.throws(() => decodeObjectId('12345'), /24 hexadecimal/);
  assert.throws(() => decodeObjectId('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
