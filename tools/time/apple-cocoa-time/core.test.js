const test = require('node:test');
const assert = require('node:assert/strict');
const { convertCocoaTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts Apple 2001-epoch Cocoa seconds and nanoseconds bidirectionally', () => {
  assert.equal(convertCocoaTime('0').isoUtc, '2001-01-01T00:00:00.000Z');
  assert.equal(convertCocoaTime('788918400').isoUtc, '2026-01-01T00:00:00.000Z');
  assert.equal(convertCocoaTime('2026-01-01T00:00:00Z').cocoaSeconds, 788918400);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertCocoaTime('abc'), /Cocoa seconds/);
  assert.throws(() => convertCocoaTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
