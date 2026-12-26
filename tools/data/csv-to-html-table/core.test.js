const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates HTML-escaped semantic table markup from CSV', () => {
  const html = run('Name,Note\nAda,"<script>x</script>"');
  assert.ok(html.includes('<th>Name</th>'));
  assert.ok(html.includes('<td>&lt;script&gt;x&lt;/script&gt;</td>'));
  assert.ok(!html.includes('<script>'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
