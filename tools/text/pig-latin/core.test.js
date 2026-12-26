const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('translates English words to Pig Latin preserving punctuation and case', () => {
  assert.equal(run('Hello, apple quick!'), 'Ellohay, appleyay ickquay!');
  assert.equal(run('APPLE', 'Alternate (-way for vowels)'), 'APPLEWAY');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
