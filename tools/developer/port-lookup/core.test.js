const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupPort, PORTS, MAX_INPUT_BYTES } = require('./core.js');
test('looks up well-known ports, services, and classifies unlisted valid port ranges', () => {
  assert.ok(PORTS.length >= 50);
  assert.equal(lookupPort('443')[0].service, 'HTTPS');
  assert.equal(lookupPort('postgres')[0].port, 5432);
  assert.match(lookupPort('60000')[0].description, /Dynamic/);
});
test('rejects ports > 65535, unmatched keywords, and oversized queries', () => {
  assert.throws(() => lookupPort('70000'), /between 0 and 65535/);
  assert.throws(() => lookupPort('no_such_proto'), /No known port/);
  assert.throws(() => lookupPort('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
