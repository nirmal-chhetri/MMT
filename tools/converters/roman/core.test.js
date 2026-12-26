const test = require('node:test');
const assert = require('node:assert/strict');
const { toRoman, fromRoman, convertRoman, MAX_INPUT_BYTES } = require('./core.js');

test('round-trips every integer 1..3999 between Arabic and canonical Roman numerals', () => {
  assert.equal(toRoman(1), 'I');
  assert.equal(toRoman(4), 'IV');
  assert.equal(toRoman(9), 'IX');
  assert.equal(toRoman(42), 'XLII');
  assert.equal(toRoman(1994), 'MCMXCIV');
  assert.equal(toRoman(2026), 'MMXXVI');
  assert.equal(toRoman(3999), 'MMMCMXCIX');

  for (let n = 1; n <= 3999; n++) {
    assert.equal(fromRoman(toRoman(n)), n);
  }

  assert.equal(convertRoman('2026', 'Auto'), 'MMXXVI');
  assert.equal(convertRoman('mmxxvi', 'Auto'), '2026');
  assert.equal(convertRoman('1984', 'Number to Roman'), 'MCMLXXXIV');
  assert.equal(convertRoman('MCMLXXXIV', 'Roman to Number'), '1984');
});

test('strictly rejects non-canonical Roman numerals, out-of-range integers, and oversized input', () => {
  for (const bad of ['', 'IIII', 'VV', 'LL', 'DD', 'IC', 'IL', 'XM', 'IIV', 'VX', 'MMMM', 'IVIV', '123']) {
    assert.throws(() => fromRoman(bad), /canonical Roman numeral/);
  }
  for (const badNum of [0, -1, 4000, 1.5, '0', '-5', '4000', '12a']) {
    assert.throws(() => toRoman(badNum), /1 (?:and|to) 3999/);
  }
  assert.throws(() => convertRoman('I'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
