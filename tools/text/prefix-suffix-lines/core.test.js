const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('applies custom prefix/suffix and quick Markdown prefixes', () => {
  assert.equal(run('[|]\n---\na\nb'), '[a]\n[b]');
  assert.equal(run('one\ntwo', 'Bullet list (- )'), '- one\n- two');
  assert.equal(run('one\ntwo', 'Markdown quote (> )'), '> one\n> two');
  assert.throws(() => run('missing separator'), /prefix \| suffix/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
