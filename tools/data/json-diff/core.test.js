const test = require('node:test');
const assert = require('node:assert/strict');
const { compareJson, MAX_INPUT_BYTES } = require('./core.js');

test('reports added, removed, and changed paths across nested objects and arrays', () => {
  const input = '{"a":1,"b":[1,2],"old":true}\n---\n{"a":2,"b":[1,3,4],"added":"ok"}';
  const summary = compareJson(input, 'Readable summary');
  assert.match(summary, /\+2 added, -1 removed, ~2 changed/);
  assert.ok(summary.includes('~ $.a: 1 -> 2'));
  assert.ok(summary.includes('+ $.b[2]: 4'));
  assert.ok(summary.includes('- $.old: true'));

  const jsonRep = JSON.parse(compareJson(input, 'JSON report'));
  assert.equal(jsonRep.equal, false);
  assert.equal(jsonRep.count, 5);

  assert.match(compareJson('{"x":1}\n---\n{"x":1}'), /identical/);
});

test('blocks prototype keys, deep nesting, missing separator, and oversized inputs', () => {
  assert.throws(() => compareJson('{"__proto__":{"a":1}}\n---\n{}'), /Unsafe key/);
  assert.throws(() => compareJson('{"a":1}'), /line containing "---"/);
  assert.throws(() => compareJson('{bad\n---\n{}'), /First JSON document is invalid/);
  assert.throws(() => compareJson('{}\n---\n{bad'), /Second JSON document is invalid/);
  const deep = '['.repeat(40) + '1' + ']'.repeat(40);
  assert.throws(() => compareJson(`${deep}\n---\n${deep.replace('1', '2')}`), /32-level depth limit/);
  assert.throws(() => compareJson('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => compareJson(null), TypeError);
});
