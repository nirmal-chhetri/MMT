const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('mm-to-px-print converts mm to pixels at 300 DPI accurately', () => {
  assert.equal(convert('25.4 @ 300').pixelsRounded, 300);
  assert.equal(convert('210 @ 300').pixelsRounded, 2480);
  assert.match(format('210 @ 300'), /2480 px/);
  assert.throws(() => convert('-5 @ 300'), />= 0/);
  assert.throws(() => convert('<b>sample</b>'), />= 0/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
