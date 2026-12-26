const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('capitalizes first letter per word, line, or whole text', () => {
  assert.equal(run('hello mMT world', 'First letter of each word'), 'Hello MMT World');
  assert.equal(run('first line\nsecond line', 'First letter of each line'), 'First line\nSecond line');
  assert.equal(run('  hello world', 'First letter of text only'), '  Hello world');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
