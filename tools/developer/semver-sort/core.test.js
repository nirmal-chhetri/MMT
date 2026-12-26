const test = require('node:test');
const assert = require('node:assert/strict');
const { sortSemvers, MAX_INPUT_BYTES } = require('./core.js');
test('follows exact SemVer 2.0.0 §11 precedence rules for prereleases and numeric segments', () => {
  const out = sortSemvers('1.0.0\n1.0.0-beta.11\n1.0.0-alpha.1\n1.0.0-beta.2\n1.0.0-alpha\n1.0.0-alpha.beta\n1.0.0-rc.1', 'Ascending').split('\n');
  assert.deepEqual(out, ['1.0.0-alpha','1.0.0-alpha.1','1.0.0-alpha.beta','1.0.0-beta.2','1.0.0-beta.11','1.0.0-rc.1','1.0.0']);
  assert.equal(sortSemvers('1.0.0-rc.1\n2.0.0\n1.5.0', 'Stable only (desc)'), '2.0.0\n1.5.0');
});
test('rejects invalid versions and oversized input', () => {
  assert.throws(() => sortSemvers('1.2'), /Invalid SemVer/);
  assert.throws(() => sortSemvers('1.0.0\n'.repeat(12000)), /65,536 byte limit/);
});
