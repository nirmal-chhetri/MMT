const test = require('node:test');
const assert = require('node:assert/strict');
const { stripAnsi, MAX_INPUT_BYTES } = require('./core.js');
test('strips ANSI CSI and OSC terminal escape sequences cleanly', () => {
  const r = stripAnsi('\x1b[31mERR\x1b[0m \x1b]0;Title\x07ok');
  assert.equal(r.cleaned, 'ERR ok');
  assert.equal(r.removedCount, 3);
  assert.equal(stripAnsi('\\033[32mOK\\033[0m', true).cleaned, 'OK');
});
test('rejects oversized input', () => {
  assert.throws(() => stripAnsi('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
