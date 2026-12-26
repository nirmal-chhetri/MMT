const test = require('node:test');
const assert = require('node:assert/strict');
const { generateUuidV5, MAX_INPUT_BYTES } = require('./core.js');
test('matches exact RFC 9562 Appendix A.4 UUID v5 test vector for DNS + www.example.com', () => {
  assert.equal(generateUuidV5('www.example.com', 'DNS'), '2ed6657d-e927-568b-95e1-2665a8aea6a2');
  assert.match(generateUuidV5('https://example.invalid', 'URL'), /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.throws(() => generateUuidV5('a', 'not-a-uuid'), /Invalid namespace/);
  assert.throws(() => generateUuidV5('a'.repeat(MAX_INPUT_BYTES + 1)), /8,192 byte limit/);
});
