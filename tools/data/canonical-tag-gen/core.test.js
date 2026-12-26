const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('normalizes canonical URLs stripping fragments and query strings safely', () => {
  assert.equal(run('https://Example.INVALID/page?utm=1#h'), '<link rel="canonical" href="https://example.invalid/page">');
  assert.equal(run('https://example.invalid/p', 'HTTP Link header'), 'Link: <https://example.invalid/p>; rel="canonical"');
  assert.throws(() => run('javascript:alert(1)'), /must use http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
