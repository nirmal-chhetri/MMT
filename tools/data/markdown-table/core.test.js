const test = require('node:test');
const assert = require('node:assert/strict');
const { csvToMarkdownTable, MAX_INPUT_BYTES } = require('./core.js');

test('converts CSV and TSV into left/center/right-aligned Markdown tables escaping pipes', () => {
  const csv = 'Name,Note\nAda,"a | b"\nLin,ok';
  const left = csvToMarkdownTable(csv, 'Left aligned');
  assert.ok(left.includes('| Name | Note   |'));
  assert.ok(left.includes('| ---- | ------ |'));
  assert.ok(left.includes('| Ada  | a \\| b |'));

  assert.ok(csvToMarkdownTable(csv, 'Center aligned').includes('| :--: | :----: |'));
  assert.ok(csvToMarkdownTable(csv, 'Right aligned').includes('| ---: | -----: |'));
  assert.ok(csvToMarkdownTable('A\tB\n1\t2').includes('| A   | B   |'));
});

test('rejects unterminated quotes, cell bombs, and oversized inputs', () => {
  assert.throws(() => csvToMarkdownTable('a,b\n"unclosed'), /Unterminated quoted field/);
  assert.throws(() => csvToMarkdownTable('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => csvToMarkdownTable(null), TypeError);
});
