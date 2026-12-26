const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeText, formatTextStats, MAX_INPUT_BYTES } = require('./core.js');

test('computes Flesch readability, grade level, syllable estimate, and top word frequency', () => {
  const sample = 'The cat sat on the mat. The cat liked the mat.';
  const s = analyzeText(sample);
  assert.equal(s.words, 11);
  assert.equal(s.sentences, 2);
  assert.equal(s.uniqueWords, 6);
  assert.deepEqual(s.topWords[0], ['the', 4]);
  assert.ok(s.fleschEase > 90);

  const report = formatTextStats(sample, 'Full report');
  assert.match(report, /Flesch Reading Ease:/);
  assert.match(report, /1\. the — 4/);
  assert.match(formatTextStats(sample, 'Top 20 word frequency'), /1\. the — 4/);
});

test('handles empty text, oversized input, and invalid types safely', () => {
  assert.equal(formatTextStats('   '), 'Enter text with words to analyze.');
  assert.throws(() => analyzeText('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => analyzeText(123), TypeError);
});
