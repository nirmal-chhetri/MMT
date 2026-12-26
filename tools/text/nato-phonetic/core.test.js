const test = require('node:test');
const assert = require('node:assert/strict');
const { textToNato, natoToText, convertNato, MAX_INPUT_BYTES } = require('./core.js');

test('converts text to NATO phonetic code words and decodes aliases back', () => {
  const out = textToNato('MMT 49');
  assert.equal(out, 'Mike Mike Tango / Four Niner');
  assert.equal(natoToText(out), 'MMT 49');
  assert.equal(convertNato('Alpha Juliet Xray / Nine', 'NATO to Text'), 'AJX 9');
});

test('preserves punctuation/newlines and rejects unknown NATO tokens or oversized input', () => {
  assert.equal(textToNato('A!\r\nB'), 'Alfa !\nBravo');
  assert.throws(() => natoToText('Alfa Banana'), /Unknown NATO code word/);
  assert.throws(() => textToNato('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => textToNato(null), TypeError);
});
