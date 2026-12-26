const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectFlags, MAX_INPUT_BYTES } = require('./core.js');
test('validates JS RegExp flags and sorts them canonically', () => {
  const r = inspectFlags('mig');
  assert.equal(r.canonical, 'gim');
  assert.equal(r.flags.length, 3);
});
test('rejects unknown, duplicate, incompatible u+v flags, and oversized input', () => {
  assert.throws(() => inspectFlags('gx'), /Unknown flag/);
  assert.throws(() => inspectFlags('gg'), /Duplicate flag/);
  assert.throws(() => inspectFlags('uv'), /cannot be combined/);
  assert.throws(() => inspectFlags('g'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
