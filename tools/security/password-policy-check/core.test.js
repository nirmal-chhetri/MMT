const test = require('node:test');
const assert = require('node:assert/strict');
const { checkPolicy, run, MAX_INPUT_BYTES } = require('./core.js');
test('evaluates NIST SP 800-63B vs legacy policies and never echoes the password', () => {
  assert.equal(checkPolicy('correct horse battery staple', 'NIST SP 800-63B (Rev 4)').passed, true);
  assert.equal(checkPolicy('password', 'NIST SP 800-63B (Rev 4)').passed, false);
  assert.equal(checkPolicy('Abcdef1234!@', 'Legacy Enterprise (12+ mixed)').passed, true);
  assert.ok(!run('SuperSecretPhrase99!').includes('SuperSecretPhrase99!'));
});
test('rejects empty and oversized input', () => {
  assert.throws(() => checkPolicy(''), /Enter a candidate/);
  assert.throws(() => checkPolicy('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
