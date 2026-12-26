const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('em-to-px converts with default and custom base font sizes', () => {
  assert.equal(convert('1.5').px, 24);
  assert.equal(convert('2 @ 18').px, 36);
  assert.equal(Object.is(convert('-0').px, 0), true);
  assert.match(format('1.5 @ 16'), /24px/);
  assert.throws(() => convert('1.5 @ 0'), /> 0 px/);
  assert.throws(() => convert('<b>sample</b>'), /valid finite/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
