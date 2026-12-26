const test = require('node:test');
const assert = require('node:assert/strict');
const { parseBigIntBase, convertBase, MAX_INPUT_BYTES } = require('./core.js');

test('converts arbitrary-precision integers beyond Number.MAX_SAFE_INTEGER', () => {
  const res = convertBase('0xFFFFFFFFFFFFFFFF1234', 16);
  assert.equal(res.Decimal, 0xFFFFFFFFFFFFFFFF1234n.toString(10));
  assert.equal(res.Hexadecimal, 'FFFFFFFFFFFFFFFF1234');
  assert.equal(res.Binary, '11111111111111111111111111111111111111111111111111111111111111110001001000110100');
  assert.equal(res['Bit length'], '80 bits');
});

test('supports underscores, prefixes, zero, and negative numbers', () => {
  assert.equal(parseBigIntBase('-0b1010_0101', 2), -165n);
  assert.deepEqual(convertBase('0', 10), {
    Binary: '0',
    Octal: '0',
    Decimal: '0',
    Hexadecimal: '0',
    'Bit length': '1 bit'
  });
});

test('rejects invalid digits, unsupported bases, and oversized inputs', () => {
  assert.throws(() => convertBase('18', 8), /not valid in Octal/);
  assert.throws(() => convertBase('10', 37), /between 2 and 36/);
  assert.throws(() => convertBase('1'.repeat(MAX_INPUT_BYTES + 1), 10), /4,096 byte limit/);
});

test('regression: uses singular "1 bit" for 1 and -1', () => {
  assert.equal(convertBase('1', 10)['Bit length'], '1 bit');
  assert.equal(convertBase('-1', 10)['Bit length'], '1 bit');
  assert.equal(convertBase('2', 10)['Bit length'], '2 bits');
});
