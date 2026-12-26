const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('strips Markdown headings, emphasis, code, lists, and links cleanly', () => {
  assert.equal(run('# **Title**\n\nSee [docs](https://example.invalid) and `code`.'), 'Title\n\nSee docs and code.');
  assert.equal(run('See [docs](https://example.invalid)', 'Keep link URLs in parens'), 'See docs (https://example.invalid)');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
