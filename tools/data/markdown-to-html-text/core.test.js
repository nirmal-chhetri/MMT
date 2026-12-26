const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts Markdown to safe escaped HTML blocking raw script tags and javascript URLs', () => {
  const html = run('# Title\n\n<script>alert(1)</script> [bad](javascript:alert(1)) [ok](https://example.invalid)');
  assert.ok(html.includes('<h1>Title</h1>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('<a href="#">bad</a>'));
  assert.ok(html.includes('<a href="https://example.invalid">ok</a>'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
