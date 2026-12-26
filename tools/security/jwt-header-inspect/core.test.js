const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectJwtSegments, MAX_INPUT_BYTES } = require('./core.js');
test('decodes JWT header, claim keys, and signature length accurately', () => {
  const r = inspectJwtSegments('eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.AAAA');
  assert.equal(r.header.alg, 'ES256');
  assert.deepEqual(r.payloadKeys, ['sub']);
  assert.equal(r.signatureBytes, 3);
  assert.throws(() => inspectJwtSegments('bad'), /3 dot-separated/);
  assert.throws(() => inspectJwtSegments('a'.repeat(MAX_INPUT_BYTES + 1)), /32,768 byte limit/);
});
