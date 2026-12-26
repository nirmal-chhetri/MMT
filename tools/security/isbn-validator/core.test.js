const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIsbn, MAX_INPUT_BYTES } = require('./core.js');
test('validates ISBN-10 (incl. X) and ISBN-13 and converts accurately', () => {
  const a = validateIsbn('978-0-306-40615-7');
  assert.equal(a.valid, true);
  assert.equal(a.isbn10, '0306406152');
  const b = validateIsbn('0-8044-2957-X');
  assert.equal(b.valid, true);
  assert.equal(b.isbn13, '9780804429573');
  assert.equal(validateIsbn('978-0-306-40615-8').valid, false);
});
test('rejects bad lengths and oversized input', () => {
  assert.throws(() => validateIsbn('12345'), /ISBN-10 .*ISBN-13/);
  assert.throws(() => validateIsbn('9'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
