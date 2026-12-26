const test = require('node:test');
const assert = require('node:assert/strict');
const { generateSlug, MAX_INPUT_BYTES } = require('./core.js');

test('normalizes Unicode accents, punctuation, and transliterations', () => {
  assert.equal(generateSlug("L'été d'Ana — Café & Straße!"), 'lete-dana-cafe-strasse');
  assert.equal(generateSlug('Hello, World 2026', 'Underscore (_)'), 'hello_world_2026');
});

test('enforces max 60 char word-boundary truncation and line-by-line mode', () => {
  const long = 'a-very-long-title-with-many-separate-words-that-exceeds-sixty-characters-easily';
  const slug = generateSlug(long, 'Hyphen (max 60 chars)');
  assert.ok(slug.length <= 60);
  assert.ok(!slug.endsWith('-'));

  assert.equal(generateSlug('First Title\n\nSecond Title!', 'Line by line'), 'first-title\nsecond-title');
});

test('rejects oversized input and non-string input', () => {
  assert.throws(() => generateSlug('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
  assert.throws(() => generateSlug(123), TypeError);
});
