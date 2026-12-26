const test = require('node:test');
const assert = require('node:assert/strict');
const { processLines, maxInputBytes, panelConfig } = require('./core.js');

test('lines: sorts naturally, reverses, and deduplicates while keeping trailing newline', () => {
  assert.equal(processLines('x10\nx2\n', 'A to Z'), 'x2\nx10\n');
  assert.equal(processLines('x10\nx2\n', 'Z to A'), 'x10\nx2\n');
  assert.equal(processLines('a\n a\na\n', 'Remove duplicates'), 'a\n a\n');
  assert.equal(panelConfig.run(panelConfig.sample, 'Remove duplicates'), 'Pears\nApples\nBananas');
});

test('lines: handles empty input and rejects oversized or invalid input', () => {
  assert.equal(processLines('', 'A to Z'), '');
  assert.throws(() => processLines('a'.repeat(maxInputBytes + 1), 'A to Z'), /400,000 bytes/);
  assert.throws(() => processLines(null, 'A to Z'), /Enter lines/);
});

test('regression: normalizes CRLF inputs cleanly on deduplicate and sort', () => {
  assert.equal(processLines('Pears\r\nApples\r\nPears', 'Remove duplicates'), 'Pears\r\nApples');
  assert.equal(processLines('Pears\r\nApples\r\nPears', 'A to Z'), 'Apples\r\nPears\r\nPears');
  assert.equal(processLines('B\r\nA\r\n', 'A to Z'), 'A\r\nB\r\n');
});
