const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTextBinary, MAX_INPUT_BYTES } = require('./core.js');

test('round-trips UTF-8 text and 4-byte emoji across binary, hex, and decimal bytes', () => {
  const sample = 'Hi 🚀';
  const bin = convertTextBinary(sample, 'Text to Binary');
  assert.equal(bin, '01001000 01101001 00100000 11110000 10011111 10011010 10000000');
  assert.equal(convertTextBinary(bin, 'Binary to Text'), sample);
  assert.equal(convertTextBinary(bin.replace(/ /g, ''), 'Binary to Text'), sample);

  const hex = convertTextBinary(sample, 'Text to Hex');
  assert.equal(hex, '48 69 20 F0 9F 9A 80');
  assert.equal(convertTextBinary(hex, 'Hex to Text'), sample);
  assert.equal(convertTextBinary('0x48 0x69', 'Hex to Text'), 'Hi');

  const dec = convertTextBinary(sample, 'Text to Decimal');
  assert.equal(dec, '72 105 32 240 159 154 128');
  assert.equal(convertTextBinary(dec, 'Decimal to Text'), sample);
});

test('rejects invalid binary/hex/decimal tokens, invalid UTF-8, and oversized inputs', () => {
  assert.throws(() => convertTextBinary('0101', 'Binary to Text'), /8-bit binary/);
  assert.throws(() => convertTextBinary('11111111', 'Binary to Text'), /valid UTF-8/);
  assert.throws(() => convertTextBinary('ZZ', 'Hex to Text'), /Invalid hex byte/);
  assert.throws(() => convertTextBinary('ABC', 'Hex to Text'), /even-length hex/);
  assert.throws(() => convertTextBinary('256', 'Decimal to Text'), /out of range/);
  assert.throws(() => convertTextBinary('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => convertTextBinary(null), TypeError);
});
