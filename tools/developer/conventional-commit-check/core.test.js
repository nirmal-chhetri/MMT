const test = require('node:test');
const assert = require('node:assert/strict');
const { checkCommit, MAX_INPUT_BYTES } = require('./core.js');
test('validates Conventional Commits and infers MAJOR/MINOR/PATCH bumps', () => {
  assert.equal(checkCommit('feat(ui): add dark toggle').bump, 'MINOR');
  assert.equal(checkCommit('fix: clamp leap day').bump, 'PATCH');
  assert.equal(checkCommit('feat!: drop legacy api').bump, 'MAJOR');
  assert.equal(checkCommit('bad commit message').valid, false);
  assert.throws(() => checkCommit('a'.repeat(MAX_INPUT_BYTES + 1)), /8,192 byte limit/);
});
