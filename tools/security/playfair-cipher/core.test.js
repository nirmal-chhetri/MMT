const test = require('node:test');
const assert = require('node:assert/strict');
const { playfair, MAX_INPUT_BYTES } = require('./core.js');
test('matches textbook Playfair MONARCHY / INSTRUMENTS vector bidirectionally', () => {
  assert.equal(playfair('MONARCHY\nINSTRUMENTS', false), 'GATLMZCLRQXA');
  assert.equal(playfair('MONARCHY\nGATLMZCLRQXA', true), 'INSTRUMENTSX');
  assert.throws(() => playfair('MONARCHY\nABC', true), /even number/);
  assert.throws(() => playfair('KEY\n' + 'A'.repeat(MAX_INPUT_BYTES)), /50,000 byte limit/);
});
