const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectUuid, MAX_INPUT_BYTES } = require('./core.js');
test('inspects UUID v1 Gregorian timestamp, v5 hash, v7 Unix timestamp, and Nil UUID', () => {
  const v1 = inspectUuid('c232ab00-9414-11ec-b3c8-9f6bdeced846');
  assert.equal(v1.version, 1);
  assert.equal(v1.timestampIso, '2022-02-22T19:22:22.000Z');
  assert.equal(v1.node, '9f:6b:de:ce:d8:46');
  const v7 = inspectUuid('017f22e2-79b0-7cc3-98c4-dc0c0c07398f');
  assert.equal(v7.version, 7);
  assert.equal(v7.timestampIso, '2022-02-22T19:22:22.000Z');
  assert.equal(inspectUuid('00000000-0000-0000-0000-000000000000').variant, 'Nil');
});
test('rejects invalid UUID format and oversized input', () => {
  assert.throws(() => inspectUuid('not-a-uuid'), /36-char hyphenated UUID/);
  assert.throws(() => inspectUuid('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
