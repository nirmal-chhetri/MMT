const test = require('node:test');
const assert = require('node:assert/strict');
const { convertNotation, formatNotation, MAX_INPUT_BYTES } = require('./core.js');

test('converts decimals, e-notation, and ×10^b across scientific, engineering, and SI prefixes', () => {
  const small = convertNotation('0.0000425');
  assert.equal(small.scientific, '4.25 × 10^-5');
  assert.equal(small.eNotation, '4.25e-5');
  assert.equal(small.engineering, '42.5 × 10^-6');
  assert.equal(small.siNotation, '42.5 µ (micro)');
  assert.equal(small.decimal, '0.0000425');

  const avo = convertNotation('6.022 × 10^23');
  assert.equal(avo.scientific, '6.022 × 10^23');
  assert.equal(avo.engineering, '602.2 × 10^21');
  assert.equal(avo.siNotation, '602.2 Z (zetta)');

  const zero = convertNotation('-0');
  assert.equal(Object.is(zero.value, 0), true);
  assert.equal(zero.scientific, '0 × 10^0');

  assert.equal(formatNotation('1250000', 'Engineering'), '1.25 × 10^6');
  assert.equal(formatNotation('-3.5e-3', 'Decimal'), '-0.0035');
});

test('rejects invalid expressions, overflows, and oversized inputs', () => {
  assert.throws(() => convertNotation('abc'), /valid decimal/);
  assert.throws(() => convertNotation('1e400'), /finite range/);
  assert.throws(() => convertNotation('1'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
