const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSqlIn, MAX_INPUT_BYTES } = require('./core.js');
test('escapes SQL quotes, deduplicates values, and validates Numbers mode', () => {
  assert.equal(buildSqlIn("a\nb\no'reilly\na"), "IN ('a', 'b', 'o''reilly')");
  assert.equal(buildSqlIn('10, 20, 10, -3.5', 'Numbers'), 'IN (10, 20, -3.5)');
  assert.equal(buildSqlIn('col"a\ncol_b', 'Double-quoted'), 'IN ("col""a", "col_b")');
});
test('rejects non-numeric values in Numbers mode and oversized input', () => {
  assert.throws(() => buildSqlIn('1; DROP TABLE x', 'Numbers'), /Non-numeric/);
  assert.throws(() => buildSqlIn('a'.repeat(MAX_INPUT_BYTES + 1)), /200,000 byte limit/);
});
