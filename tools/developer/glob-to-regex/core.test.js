const test = require('node:test');
const assert = require('node:assert/strict');
const { globToRegex, MAX_INPUT_BYTES } = require('./core.js');
test('converts glob wildcards, globstars, classes, and brace groups to accurate RegExp', () => {
  const r = new RegExp(globToRegex('src/**/*.{js,mjs}').source);
  assert.equal(r.test('src/app.js'), true);
  assert.equal(r.test('src/lib/util.mjs'), true);
  assert.equal(r.test('src/lib/util.ts'), false);
  const c = new RegExp(globToRegex('file_[!0-9]?.txt').source);
  assert.equal(c.test('file_ab.txt'), true);
  assert.equal(c.test('file_5b.txt'), false);
});
test('rejects unclosed brackets/braces, excessive nesting, and oversized input', () => {
  assert.throws(() => globToRegex('src/[a-z'), /Unclosed "\["/);
  assert.throws(() => globToRegex('src/{a,b'), /Unclosed "\{"/);
  assert.throws(() => globToRegex('{{{{{a}}}}}'), /depth of 4/);
  assert.throws(() => globToRegex('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
});
