const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates validated HTML and XML hreflang alternate tags', () => {
  assert.equal(run('en-US | https://example.invalid/us/'), '<link rel="alternate" hreflang="en-US" href="https://example.invalid/us/">');
  assert.ok(run('x-default | https://example.invalid/', 'XML Sitemap xhtml:link tags').includes('<xhtml:link'));
  assert.throws(() => run('bad_locale | https://example.invalid/'), /Invalid BCP-47/);
  assert.throws(() => run('en | javascript:alert(1)'), /must start with http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
