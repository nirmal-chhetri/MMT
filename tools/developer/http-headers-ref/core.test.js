const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupHeaders, HEADERS, MAX_INPUT_BYTES } = require('./core.js');
test('searches HTTP headers by name, category, and keyword', () => {
  assert.ok(HEADERS.length >= 30);
  assert.equal(lookupHeaders('Content-Security-Policy')[0].category, 'Security');
  assert.ok(lookupHeaders('cors').length >= 4);
  assert.ok(lookupHeaders('caching').some(h => h.name === 'ETag'));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupHeaders('zzznomatch'), /No HTTP header/);
  assert.throws(() => lookupHeaders('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
