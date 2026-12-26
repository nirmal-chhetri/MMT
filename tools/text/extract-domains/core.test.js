const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts hostnames, root domains, and counts cleanly', () => {
  const s = 'https://a.example.invalid/x b@b.example.invalid a.example.invalid';
  assert.equal(run(s, 'Unique hostnames'), 'a.example.invalid\nb.example.invalid');
  assert.equal(run(s, 'Root domains (eTLD+1 approx)'), 'example.invalid');
  assert.match(run(s, 'Sorted with counts'), /2\ta\.example\.invalid/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
