const test = require('node:test');
const assert = require('node:assert/strict');
const { formatSql, MAX_INPUT_BYTES } = require('./core.js');

test('formats SQL with uppercase keywords while preserving quoted strings, identifiers, and comments', () => {
  const input = "-- keep comment\nselect a.id, 'select from where' as txt, \"order\" from items a inner join tags t on t.item_id = a.id where a.active = 1 and t.name = 'a--b';";
  const formatted = formatSql(input, 'Format (2 spaces)');
  assert.ok(formatted.startsWith('-- keep comment\nSELECT a.id,\n  \'select from where\' AS txt,\n  "order"\nFROM items a\nINNER JOIN tags t'));
  assert.ok(formatted.includes("'select from where'"));
  assert.ok(formatted.includes('"order"'));
  assert.ok(formatted.includes("'a--b'"));
});

test('minifies SQL by removing comments and collapsing whitespace without altering strings', () => {
  const input = "SELECT /* block */ id, 'a   b' FROM users -- trailing\nWHERE active = 1;";
  assert.equal(formatSql(input, 'Minify'), "SELECT id, 'a   b' FROM users WHERE active = 1;");
});

test('handles 4-space indentation, empty input, unterminated literals, and byte limits', () => {
  const f4 = formatSql('select a, b from t where x = 1 and y = 2', 'Format (4 spaces)');
  assert.ok(f4.includes('\n    AND y = 2'));
  assert.equal(formatSql('   '), '');
  assert.throws(() => formatSql("SELECT 'unterminated"), /Unterminated string literal/);
  assert.throws(() => formatSql('SELECT /* unclosed'), /Unterminated block comment/);
  assert.throws(() => formatSql('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => formatSql(null), TypeError);
});
