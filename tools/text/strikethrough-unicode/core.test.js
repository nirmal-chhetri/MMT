const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('adds and strips Unicode strikethrough combining marks', () => {
  const s = run('ab c', 'Add strikethrough (U+0336)');
  assert.equal(s, 'a\u0336b\u0336 c\u0336');
  assert.equal(run(s, 'Remove strikethrough'), 'ab c');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
