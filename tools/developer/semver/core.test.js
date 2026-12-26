const test = require('node:test');
const assert = require('node:assert/strict');
const { parseSemver, compareSemver, bumpSemver, satisfiesRange, runSemver, MAX_INPUT_BYTES } = require('./core.js');

test('parses SemVer 2.0.0 versions, enforces precedence, and computes bumps', () => {
  const v = parseSemver('v1.2.3-alpha.1+build.9');
  assert.equal(v.major, 1);
  assert.equal(v.minor, 2);
  assert.equal(v.patch, 3);
  assert.deepEqual(v.prerelease, ['alpha', 1]);
  assert.deepEqual(v.build, ['build', '9']);

  // SemVer 2.0.0 §11 precedence order
  const ordered = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0'];
  for (let i = 0; i < ordered.length - 1; i++) {
    assert.equal(compareSemver(ordered[i], ordered[i + 1]), -1);
    assert.equal(compareSemver(ordered[i + 1], ordered[i]), 1);
  }
  assert.equal(compareSemver('1.0.0+build.1', '1.0.0+build.2'), 0);
  assert.deepEqual(bumpSemver('1.2.3'), { major: '2.0.0', minor: '1.3.0', patch: '1.2.4' });
  assert.deepEqual(bumpSemver('1.2.3-rc.1'), { major: '2.0.0', minor: '1.3.0', patch: '1.2.3' });
});

test('evaluates ^, ~, comparison, AND, and || ranges accurately', () => {
  assert.equal(satisfiesRange('1.9.0', '^1.2.3'), true);
  assert.equal(satisfiesRange('2.0.0', '^1.2.3'), false);
  assert.equal(satisfiesRange('0.2.9', '^0.2.3'), true);
  assert.equal(satisfiesRange('0.3.0', '^0.2.3'), false);
  assert.equal(satisfiesRange('0.0.3', '^0.0.3'), true);
  assert.equal(satisfiesRange('0.0.4', '^0.0.3'), false);
  assert.equal(satisfiesRange('1.2.9', '~1.2.3'), true);
  assert.equal(satisfiesRange('1.3.0', '~1.2.3'), false);
  assert.equal(satisfiesRange('1.5.0', '>=1.0.0 <2.0.0'), true);
  assert.equal(satisfiesRange('2.1.0', '^1.0.0 || ^2.0.0'), true);
  assert.match(runSemver('1.4.2, ^1.2.0', 'Check Range (version, range)'), /YES/);
});

test('rejects leading zeros, malformed versions, and oversized inputs', () => {
  assert.throws(() => parseSemver('01.2.3'), /Invalid SemVer/);
  assert.throws(() => parseSemver('1.2'), /Invalid SemVer/);
  assert.throws(() => parseSemver('1.2.3-01'), /Invalid SemVer/);
  assert.throws(() => parseSemver('1'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});
