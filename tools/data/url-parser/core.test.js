const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('parses URL components and query parameters accurately', () => {
  const out = run('https://example.invalid:8443/a/b?x=1&y=two#top');
  assert.match(out, /Hostname: example\.invalid/);
  assert.match(out, /Port:\s+8443/);
  assert.match(out, /Pathname: \/a\/b/);
  assert.equal(JSON.parse(run('https://example.invalid/p', 'JSON output')).pathname, '/p');
  assert.throws(() => run('not a url'), /valid absolute URL/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
