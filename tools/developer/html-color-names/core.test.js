const test = require('node:test');
const assert = require('node:assert/strict');
const { COLORS, lookupColor, MAX_INPUT_BYTES } = require('./core.js');
test('includes all 148 CSS named colors and finds exact & nearest hex matches', () => {
  assert.equal(COLORS.length, 148);
  assert.equal(lookupColor('rebeccapurple')[0].hex, '#663399');
  assert.equal(lookupColor('#663399')[0].name, 'rebeccapurple');
  assert.equal(lookupColor('#ff6348')[0].name, 'tomato');
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupColor('notacolorxyz'), /No CSS named color/);
  assert.throws(() => lookupColor('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
