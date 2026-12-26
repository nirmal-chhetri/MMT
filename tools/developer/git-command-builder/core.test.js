const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupGit, CMDS, MAX_INPUT_BYTES } = require('./core.js');
test('searches modern Git commands accurately', () => {
  assert.ok(CMDS.length >= 15);
  assert.match(lookupGit('undo')[0].command, /git reset --soft HEAD~1/);
  assert.match(lookupGit('force')[0].command, /--force-with-lease/);
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupGit('zzznotgit'), /No Git command/);
  assert.throws(() => lookupGit('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
