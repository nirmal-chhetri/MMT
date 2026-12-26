const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates valid XML-escaped RSS 2.0 feeds and rejects non-HTTP URLs', () => {
  const xml = run('title: A & B\nlink: https://example.invalid\n---\nPost <1> | https://example.invalid/1 | Desc | 2026-05-01');
  assert.ok(xml.includes('<title>A &amp; B</title>'));
  assert.ok(xml.includes('<title>Post &lt;1&gt;</title>'));
  assert.throws(() => run('link: javascript:alert(1)'), /must start with http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
