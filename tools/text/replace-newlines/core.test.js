const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('replaces newlines with spaces, literal escapes, br tags, or commas', () => {
  assert.equal(run('a\nb\nc', 'Single space'), 'a b c');
  assert.equal(run('a\nb', 'Literal \\n escape'), 'a\\nb');
  assert.equal(run('a\nb', 'HTML <br>'), 'a<br>b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
