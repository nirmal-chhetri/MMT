const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('in-to-px-print converts inches to pixels at 300 DPI accurately', () => {
  assert.equal(convert('8.5 @ 300').pixelsRounded, 2550);
  assert.equal(convert('1 @ 96').pixelsRounded, 96);
  assert.match(format('8.5 @ 300'), /2550 px/);
  assert.throws(() => convert('-1 @ 300'), />= 0/);
  assert.throws(() => convert('<b>sample</b>'), />= 0/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
