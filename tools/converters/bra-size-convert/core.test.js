const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('bra-size-convert converts US, UK, EU, FR, and AU sizes accurately', () => {
  const r = convert('34C');
  assert.equal(r.us, '34C');
  assert.equal(r.uk, '34C');
  assert.equal(r.eu, '75C');
  assert.equal(r.fr, '90C');
  assert.equal(r.au, '12C');
  assert.match(format('34C'), /EU : 75C/);
  assert.throws(() => convert('99Z'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /Use format/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
