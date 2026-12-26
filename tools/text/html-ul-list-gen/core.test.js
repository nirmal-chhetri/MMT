const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates HTML-escaped unordered lists blocking raw tags', () => {
  const out = run('A & B\n<b>tag</b>');
  assert.equal(out, '<ul>\n  <li>A &amp; B</li>\n  <li>&lt;b&gt;tag&lt;/b&gt;</li>\n</ul>');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
