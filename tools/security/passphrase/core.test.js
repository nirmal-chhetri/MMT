const test = require('node:test');
const assert = require('node:assert/strict');
const {
  WORDS,
  MIN_WORDS,
  MAX_WORDS,
  generatePassphrase,
  generatePassphrases,
  calculateEntropy
} = require('./core.js');

test('embeds 256 unique lowercase words and generates deterministic CSPRNG passphrases', () => {
  assert.equal(WORDS.length, 256);
  assert.equal(new Set(WORDS).size, 256);
  for (const w of WORDS) assert.match(w, /^[a-z]+$/);

  let i = 0;
  const fakeRng = buf => { for (let k = 0; k < buf.length; k++) buf[k] = (i++ * 17) & 0xff; return buf; };
  const res = generatePassphrase({ words: 6, separator: '-', titleCase: true, includeNumber: true }, fakeRng);
  assert.equal(res.words.length, 6);
  assert.match(res.passphrase, /^[A-Z][a-z]+(?:\d{2})?(?:-[A-Z][a-z]+(?:\d{2})?){5}$/);
  assert.match(res.passphrase, /\d{2}/);
  assert.equal(res.bits, Math.round((48 + Math.log2(100)) * 10) / 10);
});

test('computes exact entropy and enforces word count, batch count, and separator bounds', () => {
  assert.equal(calculateEntropy(5, false).bits, 40);
  assert.equal(calculateEntropy(10, false).strength, 'Very strong');
  assert.equal(generatePassphrases({ words: 4, count: 3 }).passphrases.length, 3);

  assert.throws(() => generatePassphrase({ words: MIN_WORDS - 1 }), /between 3 and 12/);
  assert.throws(() => generatePassphrase({ words: MAX_WORDS + 1 }), /between 3 and 12/);
  assert.throws(() => generatePassphrases({ count: 0 }), /between 1 and 20/);
  assert.throws(() => generatePassphrases({ count: 21 }), /between 1 and 20/);
  assert.throws(() => generatePassphrase({ separator: '-----' }), /at most 4/);
});
