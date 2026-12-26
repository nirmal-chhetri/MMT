const test = require('node:test');
const assert = require('node:assert/strict');
const { convertLength, formatLength, MAX_INPUT_BYTES } = require('./core.js');

test('converts cm, inches, feet & inches, meters, and mm accurately', () => {
  const fromIn = convertLength('1', 'Inches to Centimeters');
  assert.equal(fromIn.cm, 2.54);
  assert.equal(fromIn.mm, 25.4);
  assert.equal(fromIn.inches, 1);

  const exactFt = convertLength('30.48 cm');
  assert.equal(exactFt.inches, 12);
  assert.equal(exactFt.feet, 1);
  assert.equal(exactFt.feetInchesText, '1 ft 0 in (1\' 0")');

  const compound = convertLength('5 ft 9 in');
  assert.equal(compound.inches, 69);
  assert.ok(Math.abs(compound.cm - 175.26) < 1e-10);

  const quotes = convertLength('6\' 0"');
  assert.equal(quotes.inches, 72);
  assert.ok(Math.abs(quotes.cm - 182.88) < 1e-10);

  const out = formatLength('175');
  assert.match(out, /Centimeters \(cm\)\s+: 175 cm/);
  assert.match(out, /Inches \(in\)\s+: 68\.897638 in/);
  assert.match(out, /Feet & inches\s+: 5 ft 8\.9 in/);
});

test('handles rollover, -0 normalization, and invalid or oversized inputs', () => {
  const nearFt = convertLength('11.999 in');
  assert.equal(nearFt.feetInchesText, '1 ft 0 in (1\' 0")');

  const z = convertMassZero();
  function convertMassZero() { return convertLength('-0'); }
  assert.equal(Object.is(z.cm, 0), true);
  assert.equal(Object.is(z.inches, 0), true);
  assert.ok(!formatLength('-0').includes('-0'));

  assert.throws(() => convertLength(''), /Enter a length/);
  assert.throws(() => convertLength('-10 cm'), /cannot be negative/);
  assert.throws(() => convertLength('100 lightyears'), /Unknown length unit/);
  assert.throws(() => convertLength('<b>sample</b>'), /valid length/);
  assert.throws(() => convertLength('9'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
