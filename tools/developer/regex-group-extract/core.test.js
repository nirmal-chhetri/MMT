const test = require('node:test');
const assert = require('node:assert/strict');
const { extractGroups, MAX_INPUT_BYTES } = require('./core.js');
test('extracts named and positional regex capture groups accurately', () => {
  const r = extractGroups('/(?<k>[a-z]+)=(?<v>\\d+)/g\na=10 b=20');
  assert.equal(r.count, 2);
  assert.equal(r.matches[1].groups.k, 'b');
  assert.equal(r.matches[1].groups.v, '20');
  assert.throws(() => extractGroups('bad\ntext'), /regex literal/);
  assert.throws(() => extractGroups('/a/g\n' + 'a'.repeat(MAX_INPUT_BYTES)), /32,768 byte limit/);
});
