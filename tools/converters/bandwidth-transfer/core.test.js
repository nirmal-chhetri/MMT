const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('bandwidth-transfer computes transfer time accurately', () => {
  const r = convert('10 GB, 100 Mbps');
  assert.equal(r.seconds, 800);
  assert.equal(r.mbPerSec, 12.5);
  assert.equal(r.duration, '13m 20s');
  assert.match(format('10 GB, 100 Mbps'), /13m 20s/);
  assert.throws(() => convert('10 GB, 0 Mbps'), /must be > 0/);
  assert.throws(() => convert('<b>sample</b>'), /exactly two values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
