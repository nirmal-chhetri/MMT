const test = require('node:test');
const assert = require('node:assert/strict');
const { encodeQp, decodeQp, MAX_INPUT_BYTES } = require('./core.js');
test('encodes and decodes RFC 2045 Quoted-Printable including UTF-8, =, and 76-col soft wraps', () => {
  const src = 'Café = €12.50 ' + 'x'.repeat(80);
  const qp = encodeQp(src);
  assert.match(qp, /=C3=A9/);
  assert.match(qp, /=3D/);
  assert.match(qp, /=\n/);
  assert.equal(decodeQp(qp), src);
});
test('rejects invalid =XX escapes and oversized input', () => {
  assert.throws(() => decodeQp('bad=ZZ'), /Invalid Quoted-Printable/);
  assert.throws(() => encodeQp('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
