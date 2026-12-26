const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts word bigrams, trigrams, and character 3-grams sorted by frequency', () => {
  const bi = run('red blue red blue green', 'Word bigrams (2-grams)');
  assert.ok(bi.startsWith('   2  red blue'));
  assert.match(run('one two three four', 'Word trigrams (3-grams)'), /1  one two three/);
  assert.match(run('banana', 'Character 3-grams'), /2  ana/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
