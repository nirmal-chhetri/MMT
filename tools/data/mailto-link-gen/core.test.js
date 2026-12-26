const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds RFC 6068 percent-encoded mailto URIs and escaped HTML anchor tags', () => {
  const uri = run('to: ada@example.invalid\nsubject: Hello World\nbody: Line 1\nLine 2', 'Mailto URI only');
  assert.equal(uri, 'mailto:ada@example.invalid?subject=Hello%20World&body=Line%201%0ALine%202');
  assert.ok(run('to: a@example.invalid\ncc: b@example.invalid\nsubject: "hi"').includes('&amp;subject=%22hi%22'));
  assert.throws(() => run('subject: Missing To'), /to:/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
