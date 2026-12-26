const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupRegexSyntax, ITEMS, MAX_INPUT_BYTES } = require('./core.js');
test('searches regex syntax reference by token, category, or description', () => {
  assert.ok(ITEMS.length >= 18);
  assert.equal(lookupRegexSyntax('lookaround').length, 4);
  assert.ok(lookupRegexSyntax('non-capturing')[0].token.includes('(?:'));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupRegexSyntax('zzzmissing'), /No regex syntax/);
  assert.throws(() => lookupRegexSyntax('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
