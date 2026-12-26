const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates escaped SEO, OG, and Twitter meta tags without attribute injection', () => {
  const out = run('title=A & "B" <tag>\ndescription=Fast\nurl=https://example.invalid/');
  assert.ok(out.includes('<title>A &amp; &quot;B&quot; &lt;tag&gt;</title>'));
  assert.ok(out.includes('og:title'));
  assert.ok(out.includes('twitter:card'));
  assert.throws(() => run('title=X\nurl=javascript:alert(1)'), /http:\/\/ or https:\/\//);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
