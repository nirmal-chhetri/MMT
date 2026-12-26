const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('applies AP, Chicago, and sentence case rules including minor words and endpoints', () => {
  assert.equal(run('a guide to the API in a browser', 'AP Style'), 'A Guide to the API in a Browser');
  assert.equal(run('waiting in the rain for', 'AP Style'), 'Waiting in the Rain For');
  assert.equal(run('walk into the light', 'Chicago Style'), 'Walk into the Light');
  assert.equal(run('HELLO WORLD. HOW ARE YOU?', 'Sentence case'), 'Hello world. How are you?');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
