const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('filters NDJSON lines by nested dot-path rules and blocks prototype paths', () => {
  const nd = '{"a":{"k":"yes"}}\n{"a":{"k":"no"}}';
  assert.equal(run('a.k=yes\n---\n' + nd), '{"a":{"k":"yes"}}');
  assert.equal(run('a.k=yes\n---\n' + nd, 'Count matches'), 'Matched 1 of 2 records.');
  assert.throws(() => run('__proto__.x=1\n---\n{"a":1}'), /Unsafe path segment/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
