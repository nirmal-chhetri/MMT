const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('modulo-calc handles Euclidean mod, negative dividends, powmod, and modinv', () => {
  const r = calculate('-7, 5');
  assert.equal(r.euclidean, '3');
  assert.equal(r.truncated, '-2');

  const pow = calculate('2, 10, 1000', 'Modular Power (a^b mod m)');
  assert.equal(pow.result, '24');

  const inv = calculate('3, 11', 'Modular Inverse (a^-1 mod m)');
  assert.equal(inv.inverse, '4');

  assert.match(format('127, 13'), /Euclidean mod\s+: 10/);
  assert.throws(() => calculate('10, 0'), /cannot be 0/);
  assert.throws(() => calculate('6, 9', 'Modular Inverse (a^-1 mod m)'), /No modular inverse/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 integers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
