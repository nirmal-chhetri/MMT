const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds encoded UTM links and inspects UTM parameters cleanly', () => {
  const link = run('url=https://example.invalid/post\nsource=docs\nmedium=web\ncampaign=spring sale');
  assert.equal(link, 'https://example.invalid/post?utm_source=docs&utm_medium=web&utm_campaign=spring+sale');
  assert.match(run(link, 'Inspect UTM parameters'), /utm_campaign:\s*spring sale/);
  assert.throws(() => run('url=javascript:alert(1)'), /http:\/\/ or https:\/\//);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
