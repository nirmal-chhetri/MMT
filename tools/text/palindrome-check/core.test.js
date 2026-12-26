const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('detects palindromes across phrases, strict mode, emoji, and multi-line lists', () => {
  assert.match(run('A man, a plan, a canal: Panama!'), /Yes — palindrome/);
  assert.match(run('🚀a🚀', 'Strict exact match'), /Yes — palindrome/);
  assert.match(run('Racecar', 'Strict exact match'), /No — not a palindrome/);
  assert.equal(run('level\nhello', 'Check each line'), '[PALINDROME] level\n[NOT PALINDROME] hello');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
