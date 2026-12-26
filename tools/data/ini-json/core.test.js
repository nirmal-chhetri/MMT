const test = require('node:test');
const assert = require('node:assert/strict');
const { iniToJson, jsonToIni, convertIniJson, MAX_INPUT_BYTES } = require('./core.js');

test('converts INI and .env files with sections, exports, quotes, and comments to JSON and back', () => {
  const src = '# env\nexport APP="MMT Local"\nPORT=8788\n[db]\nssl = true ; comment\nname = \'test\'';
  const obj = JSON.parse(iniToJson(src));
  assert.deepEqual(obj, { APP: 'MMT Local', PORT: 8788, db: { ssl: true, name: 'test' } });

  const ini = jsonToIni(JSON.stringify(obj));
  assert.deepEqual(JSON.parse(convertIniJson(ini, 'INI / ENV to JSON')), obj);
});

test('blocks prototype pollution keys in sections and entries, plus malformed/oversized inputs', () => {
  assert.throws(() => iniToJson('[__proto__]\npolluted=1'), /Unsafe key/);
  assert.throws(() => iniToJson('constructor=bad'), /Unsafe key/);
  assert.throws(() => jsonToIni('{"__proto__":{"a":1}}'), /Unsafe key/);
  assert.throws(() => iniToJson('[unclosed'), /Unclosed section header/);
  assert.throws(() => iniToJson('a="unterminated'), /Unterminated double-quoted/);
  assert.throws(() => iniToJson('a=' + 'x'.repeat(MAX_INPUT_BYTES)), /400,000 byte limit/);
  assert.throws(() => iniToJson(null), TypeError);
});
