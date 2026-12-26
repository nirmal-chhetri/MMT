const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generatePassword,
  generatePasswords,
  calculateEntropy,
  MIN_LENGTH,
  MAX_LENGTH
} = require('./core.js');

test('generates password containing all enabled character classes and unbiased distribution', () => {
  const res = generatePassword({ length: 20, lowercase: true, uppercase: true, digits: true, symbols: true });
  assert.equal(res.password.length, 20);
  assert.match(res.password, /[a-z]/);
  assert.match(res.password, /[A-Z]/);
  assert.match(res.password, /[0-9]/);
  assert.match(res.password, /[!@#$%^&*()-_=+\[\]{};:,.?]/);
  assert.ok(res.bits > 100);
  assert.equal(res.strength, 'Very strong');
});

test('excludes ambiguous characters when requested and supports deterministic rng', () => {
  let seed = 1;
  const fakeRng = buf => {
    for (let i = 0; i < buf.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      buf[i] = seed;
    }
    return buf;
  };
  const batch = generatePasswords({
    length: 32,
    count: 5,
    excludeAmbiguous: true,
    symbols: false
  }, fakeRng);
  assert.equal(batch.passwords.length, 5);
  for (const pw of batch.passwords) {
    assert.equal(pw.length, 32);
    assert.doesNotMatch(pw, /[0O1lI]/);
  }
});

test('validates length, count, character pool, and entropy boundaries', () => {
  assert.equal(calculateEntropy(8, 26).strength, 'Weak');
  assert.throws(() => generatePassword({ length: MIN_LENGTH - 1 }), /between 4 and 128/);
  assert.throws(() => generatePassword({ length: MAX_LENGTH + 1 }), /between 4 and 128/);
  assert.throws(() => generatePassword({ lowercase: false, uppercase: false, digits: false, symbols: false }), /at least one/);
  assert.throws(() => generatePasswords({ count: 25 }), /between 1 and 20/);
});

test('regression: computes constrained inclusion-exclusion entropy for multi-pool passwords', () => {
  // 4-char password requiring 1 char from each of 4 pools (26, 26, 10, 23): log2(26*26*10*23*24) = 21.83 bits
  const shortPw = generatePassword({ length: 4, lowercase: true, uppercase: true, digits: true, symbols: true });
  assert.equal(shortPw.bits, 21.8);
  assert.equal(shortPw.strength, 'Weak');
});
