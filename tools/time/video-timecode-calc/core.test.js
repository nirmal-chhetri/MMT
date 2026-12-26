const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTimecode, MAX_INPUT_BYTES } = require('./core.js');
test('converts SMPTE NDF timecode and frame counts bidirectionally', () => {
  assert.equal(convertTimecode('00:01:30:12', '24 fps').totalFrames, 2172);
  assert.equal(convertTimecode('2172', '24 fps').timecode, '00:01:30:12');
  assert.throws(() => convertTimecode('00:00:00:24', '24 fps'), /must be < 24/);
  assert.throws(() => convertTimecode('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
