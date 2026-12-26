const test = require('node:test');
const assert = require('node:assert/strict');
const { urlEncodeAll, MAX_INPUT_BYTES } = require('./core.js');
test('encodes RFC 3986 reserved chars and all-bytes mode accurately', () => {
  assert.equal(urlEncodeAll("!(a)*"), '%21%28a%29%2A');
  assert.equal(urlEncodeAll('Hi', 'Every byte (%XX)'), '%48%69');
  assert.throws(() => urlEncodeAll('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
