const test = require('node:test');
const assert = require('node:assert/strict');
const { yamlToJson, jsonToYaml, convertYamlJson, MAX_INPUT_BYTES } = require('./core.js');

test('converts YAML mappings, nested lists, flow syntax, block scalars, and comments to JSON', () => {
  const yaml = [
    '# Comment',
    'name: MMT',
    'offline: true',
    'count: 50',
    'empty: null',
    'tags: [fast, "safe: yes"]',
    'items:',
    '  - id: 1',
    '    label: alpha',
    '  - id: 2',
    '    label: beta',
    'note: |-',
    '  line one',
    '  line two'
  ].join('\n');
  const parsed = JSON.parse(yamlToJson(yaml));
  assert.deepEqual(parsed, {
    name: 'MMT',
    offline: true,
    count: 50,
    empty: null,
    tags: ['fast', 'safe: yes'],
    items: [
      { id: 1, label: 'alpha' },
      { id: 2, label: 'beta' }
    ],
    note: 'line one\nline two'
  });
});

test('converts JSON back to YAML and round-trips cleanly', () => {
  const src = { app: 'MMT', enabled: true, ratio: 1.5, list: ['a', 'true', '123', { k: 'v' }] };
  const yaml = jsonToYaml(JSON.stringify(src));
  assert.deepEqual(JSON.parse(yamlToJson(yaml)), src);
  assert.equal(convertYamlJson('{"ok":true}', 'JSON to YAML'), 'ok: true');
});

test('blocks prototype pollution keys, anchors/aliases, tabs, and deep nesting', () => {
  assert.throws(() => yamlToJson('__proto__:\n  polluted: true'), /Unsafe key/);
  assert.throws(() => yamlToJson('constructor: bad'), /Unsafe key/);
  assert.throws(() => yamlToJson('prototype: bad'), /Unsafe key/);
  assert.throws(() => yamlToJson('{__proto__: 1}'), /Unsafe key/);
  assert.throws(() => jsonToYaml('{"__proto__":{"polluted":true}}'), /Unsafe key/);
  assert.throws(() => yamlToJson('a: &ref [1, 2]\nb: *ref'), /anchors and aliases/);
  assert.throws(() => yamlToJson('a:\n\tb: 1'), /tabs/);

  const deepYaml = Array.from({ length: 40 }, (_, i) => '  '.repeat(i) + 'k:').join('\n') + '\n' + '  '.repeat(40) + '1';
  assert.throws(() => yamlToJson(deepYaml), /32-level depth limit/);
  const deepJson = '['.repeat(40) + '1' + ']'.repeat(40);
  assert.throws(() => jsonToYaml(deepJson), /32-level depth limit/);
});

test('handles CRLF, oversized inputs, and invalid types safely', () => {
  assert.deepEqual(JSON.parse(yamlToJson('a: 1\r\nb: 2\r\n')), { a: 1, b: 2 });
  assert.throws(() => yamlToJson('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => yamlToJson(123), TypeError);
  assert.throws(() => jsonToYaml('{bad'), /Invalid JSON/);
});
