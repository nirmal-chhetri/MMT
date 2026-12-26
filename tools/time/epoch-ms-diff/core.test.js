const test = require('node:test');
const assert = require('node:assert/strict');
const { diffTimestamps, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact millisecond deltas between epochs and ISO strings', () => {
  const r = diffTimestamps('1700000000000, 1700003661250');
  assert.equal(r.diffMs, 3661250);
  assert.equal(r.human, '01:01:01.250');
  assert.throws(() => diffTimestamps('only-one'), /Enter two timestamps/);
  assert.throws(() => diffTimestamps('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
