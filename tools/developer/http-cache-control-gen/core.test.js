const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCacheControl, MAX_INPUT_BYTES } = require('./core.js');
test('builds preset and custom Cache-Control headers', () => {
  assert.equal(buildCacheControl('', 'Sensitive / No-Store'), 'Cache-Control: no-store, max-age=0');
  assert.equal(buildCacheControl('public, max-age=600'), 'Cache-Control: public, max-age=600');
  assert.throws(() => buildCacheControl('bad directive!'), /Invalid Cache-Control/);
  assert.throws(() => buildCacheControl('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
