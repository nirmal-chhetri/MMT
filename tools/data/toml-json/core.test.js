const test = require('node:test');
const assert = require('node:assert/strict');
const { tomlToJson, jsonToToml, convertTomlJson, MAX_INPUT_BYTES } = require('./core.js');

test('converts TOML tables, arrays of tables, dotted keys, inline tables, and multiline arrays to JSON and back', () => {
  const src = [
    '# config',
    'title = "MMT"',
    'port = 8_788',
    'enabled = true',
    'meta.tier = 1',
    'inline = { a = 1, b = "ok" }',
    'list = [',
    '  "one",',
    '  "two"',
    ']',
    '[[items]]',
    'id = 1',
    '[[items]]',
    'id = 2'
  ].join('\n');
  const parsed = JSON.parse(tomlToJson(src));
  assert.deepEqual(parsed, {
    title: 'MMT',
    port: 8788,
    enabled: true,
    meta: { tier: 1 },
    inline: { a: 1, b: 'ok' },
    list: ['one', 'two'],
    items: [{ id: 1 }, { id: 2 }]
  });

  const toml = jsonToToml(JSON.stringify(parsed));
  assert.deepEqual(JSON.parse(convertTomlJson(toml, 'TOML to JSON')), parsed);
});

test('blocks prototype pollution, deep nesting, null in JSON->TOML, and oversized input', () => {
  assert.throws(() => tomlToJson('[__proto__]\npolluted = true'), /Unsafe key/);
  assert.throws(() => tomlToJson('a.constructor = 1'), /Unsafe key/);
  assert.throws(() => tomlToJson('x = { prototype = 1 }'), /Unsafe key/);
  assert.throws(() => jsonToToml('{"__proto__":{"a":1}}'), /Unsafe key/);
  assert.throws(() => jsonToToml('{"x":null}'), /does not support null/);

  const deep = 'a = ' + '['.repeat(40) + '1' + ']'.repeat(40);
  assert.throws(() => tomlToJson(deep), /32-level depth limit/);
  assert.throws(() => tomlToJson('a = "' + 'x'.repeat(MAX_INPUT_BYTES) + '"'), /400,000 byte limit/);
  assert.throws(() => tomlToJson(123), TypeError);
});
