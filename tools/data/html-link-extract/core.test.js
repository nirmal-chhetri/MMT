const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts href URLs and anchor text from HTML without DOMParser', () => {
  const html = '<a href="https://example.invalid/a">One</a><a href="/b">Two</a>';
  assert.equal(run(html), 'https://example.invalid/a\n/b');
  assert.equal(run(html, 'Text -> URL list'), 'One -> https://example.invalid/a\nTwo -> /b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
