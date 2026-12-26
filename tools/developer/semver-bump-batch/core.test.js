const test = require('node:test');
const assert = require('node:assert/strict');
const { bumpSemver, MAX_INPUT_BYTES } = require('./core.js');
test('bumps patch, minor, major, and rc prerelease versions cleanly', () => {
  assert.equal(bumpSemver('v1.4.2', 'Patch'), 'v1.4.3');
  assert.equal(bumpSemver('1.4.2', 'Minor'), '1.5.0');
  assert.equal(bumpSemver('1.4.2', 'Major'), '2.0.0');
  assert.equal(bumpSemver('1.4.2', 'Pre-minor (rc.0)'), '1.5.0-rc.0');
  assert.throws(() => bumpSemver('not-semver'), /Invalid SemVer/);
  assert.throws(() => bumpSemver('1.0.0\n'.repeat(6000)), /32,768 byte limit/);
});
