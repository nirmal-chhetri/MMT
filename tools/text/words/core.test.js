const test = require('node:test');
const assert = require('node:assert/strict');
const { wordStats, maxInputBytes, panelConfig } = require('./core.js');

test('words: counts nonempty runs, Unicode code points, and blank lines', () => {
  assert.deepEqual(wordStats('  a\t🍐\n\n'), {
    Words: 2,
    Characters: 7,
    Lines: 3,
    'Reading time': '1 min'
  });
  assert.deepEqual(wordStats(''), {
    Words: 0,
    Characters: 0,
    Lines: 0,
    'Reading time': '0 min'
  });
  assert.deepEqual(panelConfig.run(panelConfig.sample), {
    Words: 8,
    Characters: 39,
    Lines: 1,
    'Reading time': '1 min'
  });
});

test('words: handles boundary and rejects oversized or non-string inputs', () => {
  const exactAscii = 'a'.repeat(maxInputBytes);
  assert.equal(wordStats(exactAscii).Words, 1);

  const exactUtf8 = '🍐'.repeat(maxInputBytes / 4);
  assert.equal(wordStats(exactUtf8).Characters, maxInputBytes / 4);

  assert.throws(() => wordStats('a'.repeat(maxInputBytes + 1)), /400,000 bytes/);
  assert.throws(() => wordStats('🍐'.repeat(maxInputBytes / 4) + 'a'), /400,000 bytes/);
  assert.throws(() => wordStats(null), /Enter text/);
});

test('regression: normalizes CRLF and bare CR for line and character counts', () => {
  assert.deepEqual(wordStats('a\r\nb'), { Words: 2, Characters: 3, Lines: 2, 'Reading time': '1 min' });
  assert.deepEqual(wordStats('a\rb'), { Words: 2, Characters: 3, Lines: 2, 'Reading time': '1 min' });
});
