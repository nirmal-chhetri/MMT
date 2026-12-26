const test = require('node:test');
const assert = require('node:assert/strict');
const { processJsonPath, queryPath, MAX_INPUT_BYTES } = require('./core.js');

test('extracts paths, unique keys, and flattened dot-path maps', () => {
  const sample = '{"a":{"b":[1,{"c":"ok"}]},"d.e":true}';
  const paths = processJsonPath(sample, 'Extract all paths');
  assert.ok(paths.includes('$.a.b[1].c'));
  assert.ok(paths.includes('$["d.e"]'));

  const keys = processJsonPath(sample, 'Extract unique keys').split('\n');
  assert.deepEqual(keys, ['a', 'b', 'c', 'd.e']);

  const flat = JSON.parse(processJsonPath(sample, 'Flatten to dot paths'));
  assert.equal(flat['$.a.b[0]'], 1);
  assert.equal(flat['$.a.b[1].c'], 'ok');
  assert.equal(flat['$["d.e"]'], true);
});

test('queries dot, bracket, and wildcard paths safely', () => {
  const input = '$.tools[*].id\n---\n{"tools":[{"id":"a"},{"id":"b"}]}';
  assert.deepEqual(JSON.parse(processJsonPath(input, 'Query path (path\\n---\\njson)')), ['a', 'b']);
  assert.equal(queryPath({ a: { b: [10, 20] } }, '$.a.b[1]'), '20');
  assert.match(queryPath({ a: 1 }, '$.missing'), /No match found/);
});

test('blocks prototype keys, deep nesting, invalid paths, and oversized inputs', () => {
  assert.throws(() => processJsonPath('{"__proto__":{"x":1}}'), /Unsafe key/);
  assert.throws(() => queryPath({ a: 1 }, '$.__proto__'), /Unsafe path segment/);
  assert.throws(() => processJsonPath('['.repeat(40) + '1' + ']'.repeat(40)), /32-level depth limit/);
  assert.throws(() => processJsonPath('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => processJsonPath(123), TypeError);
});
