const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHsts, MAX_INPUT_BYTES } = require('./core.js');
test('builds HSTS headers and checks hstspreload.org eligibility accurately', () => {
  const pre = buildHsts('', 'Preload Ready (2 yr)');
  assert.equal(pre.preloadEligible, true);
  assert.equal(pre.header, 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload');
  assert.equal(buildHsts('300', 'Rollout Test (5 min)').preloadEligible, false);
});
test('rejects out-of-range max-age and oversized input', () => {
  assert.throws(() => buildHsts('9999999999'), /between 0 and/);
  assert.throws(() => buildHsts('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
