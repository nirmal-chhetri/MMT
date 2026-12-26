const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wraps text at column width and unwraps hard-wrapped paragraphs', () => {
  const wrapped = run('one two three four five six seven', 'Wrap at 15 chars'.replace('15', '40'));
  assert.ok(wrapped.split('\n').every(l => l.length <= 40));
  const w40 = run('alpha beta gamma delta epsilon zeta eta theta iota kappa', 'Wrap at 40 chars');
  assert.ok(w40.includes('\n'));
  assert.ok(w40.split('\n').every(l => l.length <= 40));
  assert.equal(run('line one\nline two\n\npara two', 'Unwrap paragraphs'), 'line one line two\n\npara two');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
