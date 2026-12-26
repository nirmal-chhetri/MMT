const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateContrast, parseHexColor, MAX_INPUT_BYTES } = require('./core.js');

test('computes WCAG 2.2 contrast ratios accurately for black/white and brand colors', () => {
  const bw = evaluateContrast('#000', '#ffffff');
  assert.equal(bw.ratioText, '21.00:1');
  assert.equal(bw.aaNormal, true);
  assert.equal(bw.aaaNormal, true);

  const same = evaluateContrast('#2557db', '#2557DB');
  assert.equal(same.ratioText, '1.00:1');
  assert.equal(same.aaNormal, false);
  assert.equal(same.aaLarge, false);

  const largeOnly = evaluateContrast('#767676', '#ffffff');
  assert.ok(largeOnly.ratio >= 4.5);
  assert.equal(largeOnly.aaNormal, true);
  assert.equal(largeOnly.aaaNormal, false);
});

test('validates hex inputs and 1,024 byte limit', () => {
  assert.equal(parseHexColor('abc').hex, '#AABBCC');
  assert.throws(() => evaluateContrast('#12345', '#fff'), /3 or 6 hex digits/);
  assert.throws(() => evaluateContrast('#' + '0'.repeat(MAX_INPUT_BYTES), '#fff'), /1,024 byte limit/);
});

test('regression: floors display ratio so failing contrast never rounds up to 4.50:1', () => {
  const edge = evaluateContrast('#168484', '#FFFFFF');
  assert.ok(edge.ratio < 4.5);
  assert.equal(edge.aaNormal, false);
  assert.equal(edge.ratioText, '4.49:1');
});
