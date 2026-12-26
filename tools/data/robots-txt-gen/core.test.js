const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates valid robots.txt rules with sitemap and AI crawler presets', () => {
  const r = run('sitemap=https://example.invalid/sitemap.xml\ndisallow=/private/');
  assert.ok(r.includes('User-agent: *\nDisallow: /private/'));
  assert.ok(r.includes('Sitemap: https://example.invalid/sitemap.xml'));
  assert.ok(run('', 'Block AI training bots').includes('User-agent: GPTBot'));
  assert.throws(() => run('sitemap=ftp://bad'), /http:\/\/ or https:\/\//);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
