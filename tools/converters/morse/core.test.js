const test = require('node:test');
const assert = require('node:assert/strict');
const { textToMorse, morseToText, translateMorse, MAX_INPUT_BYTES } = require('./core.js');

test('encodes and decodes International Morse including digits, punctuation, and word breaks', () => {
  const morse = textToMorse('SOS! MMT 2026');
  assert.equal(morse, '... --- ... -.-.-- / -- -- - / ..--- ----- ..--- -....');
  assert.equal(morseToText(morse), 'SOS! MMT 2026');
  assert.equal(translateMorse('.... . .-.. .-.. --- / .-- --- .-. .-.. -..', 'Morse to Text'), 'HELLO WORLD');
});

test('supports multiline text and typographic dot/dash variants on decode', () => {
  assert.equal(textToMorse('Hi\r\nOK'), '.... ..\n--- -.-');
  assert.equal(morseToText('···· ··   ——— —·—'), 'HI OK');
});

test('rejects unsupported Unicode/emoji characters, invalid Morse tokens, and oversized inputs', () => {
  assert.throws(() => textToMorse('Hello 😀'), /Unsupported character/);
  assert.throws(() => morseToText('........'), /Unknown Morse sequence/);
  assert.throws(() => textToMorse('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => textToMorse(123), TypeError);
});
