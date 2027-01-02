const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('WORDS bank contains 160 words and generatePassage respects count without adjacent repeats', () => {
  assert.equal(core.WORDS.length, 160);
  let i = 0;
  const draws = [0, 0, 1, 2, 2, 3, 4, 5, 6, 7];
  const passage = core.generatePassage(10, () => draws[i++ % draws.length]);
  const parts = passage.split(' ');
  assert.equal(parts.length, 10);
  for (let k = 1; k < parts.length; k++) {
    assert.notEqual(parts[k], parts[k - 1]);
  }
  assert.throws(() => core.generatePassage(2), /between 5 and 200/);
});

test('computeTypingStats calculates WPM, raw WPM, accuracy and errors using 5 chars per word', () => {
  // 25 correct chars in 30 seconds (0.5 min) => (25 / 5) / 0.5 = 10 WPM
  const s1 = core.computeTypingStats('abcde fghij klmno pqrst u', 'abcde fghij klmno pqrst u', 30000);
  assert.equal(s1.wpm, 10);
  assert.equal(s1.rawWpm, 10);
  assert.equal(s1.accuracy, 100);
  assert.equal(s1.incorrectChars, 0);
  assert.equal(s1.finished, true);

  // 20 correct, 5 incorrect in 60s => raw 5 WPM, net/correct 4 WPM, 80% accuracy
  const s2 = core.computeTypingStats('abcde fghij klmno pqrst u', 'abcde fghij klmno pqXXXXX', 60000);
  assert.equal(s2.totalChars, 25);
  assert.equal(s2.rawWpm, 5);
  assert.equal(s2.correctChars, 20);
  assert.equal(s2.incorrectChars, 5);
  assert.equal(s2.wpm, 4);
  assert.equal(s2.accuracy, 80);

  // Zero elapsed time does not produce NaN or Infinity
  const s3 = core.computeTypingStats('hello', '', 0);
  assert.equal(s3.wpm, 0);
  assert.equal(s3.rawWpm, 0);
  assert.equal(s3.accuracy, 100);
  assert.equal(s3.finished, false);
});
