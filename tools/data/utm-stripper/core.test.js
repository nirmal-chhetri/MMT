const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('strips UTM, fbclid, and gclid trackers while preserving functional query params', () => {
  assert.equal(run('https://example.invalid/p?id=42&utm_source=x&fbclid=1'), 'https://example.invalid/p?id=42');
  assert.equal(run('https://example.invalid/p?id=42', 'Strip ALL query parameters'), 'https://example.invalid/p');
  assert.throws(() => run('javascript:alert(1)'), /must use http/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
