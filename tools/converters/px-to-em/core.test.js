const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('px-to-em converts with default and custom base sizes', () => {
  assert.equal(convert('24').em, 1.5);
  assert.equal(convert('36 @ 18').em, 2);
  assert.equal(Object.is(convert('-0').em, 0), true);
  assert.match(format('24 @ 16'), /1\.5em/);
  assert.throws(() => convert('24 @ 0'), /> 0 px/);
  assert.throws(() => convert('<b>sample</b>'), /valid finite/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
