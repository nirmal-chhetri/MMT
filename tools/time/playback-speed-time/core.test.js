const test = require('node:test');
const assert = require('node:assert/strict');
const { calcPlayback, MAX_INPUT_BYTES } = require('./core.js');
test('computes playback duration and time saved accurately', () => {
  const r = calcPlayback('01:30:00, 1.5x');
  assert.equal(r.rows[0].adjusted, '01:00:00');
  assert.equal(r.rows[0].saved, '00:30:00');
  assert.throws(() => calcPlayback('01:00:00, 10x'), /between 0.25x and 8x/);
  assert.throws(() => calcPlayback('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
