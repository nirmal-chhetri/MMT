const test = require('node:test');
const assert = require('node:assert/strict');
const { vigenere, MAX_INPUT_BYTES } = require('./core.js');
test('encrypts and decrypts canonical Vigenere vector accurately', () => {
  assert.equal(vigenere('LEMON\nAttack at dawn!', false), 'Lxfopv ef rnhr!');
  assert.equal(vigenere('LEMON\nLxfopv ef rnhr!', true), 'Attack at dawn!');
  assert.throws(() => vigenere('123\nabc'), /at least one ASCII letter/);
  assert.throws(() => vigenere('A\n' + 'x'.repeat(MAX_INPUT_BYTES)), /100,000 byte limit/);
});
