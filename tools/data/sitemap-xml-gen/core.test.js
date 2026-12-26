const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates deduplicated XML-escaped sitemap.xml and rejects unsafe schemes', () => {
  const xml = run('https://example.invalid/?a=1&b=2, 2026-01-15\nhttps://example.invalid/?a=1&b=2');
  assert.ok(xml.includes('<loc>https://example.invalid/?a=1&amp;b=2</loc>'));
  assert.ok(xml.includes('<lastmod>2026-01-15</lastmod>'));
  assert.equal((xml.match(/<url>/g) || []).length, 1);
  assert.throws(() => run('javascript:alert(1)'), /http:\/\/ and https:\/\//);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
