const test = require('node:test');
const assert = require('node:assert/strict');
const { transformCipher, MAX_INPUT_BYTES } = require('./core.js');

test('transforms ROT13, ROT47, Atbash, Caesar +3/-3, and all 25 shifts preserving emoji', () => {
  const s = 'Hello, World! 🚀';
  const r13 = transformCipher(s, 'ROT13');
  assert.equal(r13, 'Uryyb, Jbeyq! 🚀');
  assert.equal(transformCipher(r13, 'ROT13'), s);

  const r47 = transformCipher('MMT 2026!', 'ROT47');
  assert.equal(transformCipher(r47, 'ROT47'), 'MMT 2026!');

  assert.equal(transformCipher('AbcZ', 'Atbash'), 'ZyxA');
  const c3 = transformCipher('Attack at Dawn', 'Caesar +3 (encode)');
  assert.equal(c3, 'Dwwdfn dw Gdzq');
  assert.equal(transformCipher(c3, 'Caesar -3 (decode)'), 'Attack at Dawn');

  const all = transformCipher('abc', 'All 25 Caesar shifts').split('\n');
  assert.equal(all.length, 25);
  assert.equal(all[2], '+03: def');
});

test('enforces byte and shift-expansion bounds', () => {
  assert.throws(() => transformCipher('a'.repeat(20001), 'All 25 Caesar shifts'), /20,000 characters/);
  assert.throws(() => transformCipher('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => transformCipher(null), TypeError);
});
