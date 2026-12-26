const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped OG & Twitter Card tags and validates image/page URLs', () => {
  const out = run('title: "Safe" <Title>\nurl: https://example.invalid\nimage: https://example.invalid/a.png');
  assert.ok(out.includes('content="&quot;Safe&quot; &lt;Title&gt;"'));
  assert.ok(out.includes('summary_large_image'));
  assert.throws(() => run('title: Hi\nimage: javascript:alert(1)'), /must start with http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
