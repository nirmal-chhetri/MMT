const test = require('node:test');
const assert = require('node:assert/strict');
const { checkSlug, MAX_INPUT_BYTES } = require('./core.js');
test('validates clean slugs and normalizes messy titles with diacritics', () => {
  assert.equal(checkSlug('offline-privacy-tools-2026').valid, true);
  const messy = checkSlug('My_Awesome--Café Post!');
  assert.equal(messy.valid, false);
  assert.equal(messy.suggested, 'my-awesome-cafe-post');
  assert.equal(checkSlug('admin').valid, false);
});
test('rejects empty and oversized input', () => {
  assert.throws(() => checkSlug(''), /Enter a URL slug/);
  assert.throws(() => checkSlug('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
