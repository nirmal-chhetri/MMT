const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeShell, MAX_INPUT_BYTES } = require('./core.js');
test('quotes arbitrary strings safely for POSIX sh and ANSI-C Bash', () => {
  assert.equal(escapeShell("it's $HOME"), "'it'\\''s $HOME'");
  assert.equal(escapeShell('safe_file.txt'), 'safe_file.txt');
  assert.equal(escapeShell("a'b\nc", "ANSI-C ($'...')"), "$'a\\'b\\nc'");
  assert.throws(() => escapeShell('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
