const test = require('node:test');
const assert = require('node:assert/strict');
const { escapePowerShell, MAX_INPUT_BYTES } = require('./core.js');
test('escapes PowerShell single-quoted and double-quoted strings accurately', () => {
  assert.equal(escapePowerShell("it's $var"), "'it''s $var'");
  assert.equal(escapePowerShell('a"$x', 'Double-quoted (backtick)'), '"a`"`$x"');
  assert.throws(() => escapePowerShell('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
