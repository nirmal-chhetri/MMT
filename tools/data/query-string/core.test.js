const test = require('node:test');
const assert = require('node:assert/strict');
const { parseQueryString, buildQueryString, transformQueryString, MAX_INPUT_BYTES } = require('./core.js');

test('parses full URLs, duplicate keys, plus spaces, and UTF-8 emoji into JSON', () => {
  const json = parseQueryString('https://example.invalid/s?q=hello+world&tag=a&tag=b&flag&e=%F0%9F%9A%80#top');
  assert.deepEqual(JSON.parse(json), {
    q: 'hello world',
    tag: ['a', 'b'],
    flag: '',
    e: '🚀'
  });
  assert.equal(parseQueryString('https://example.invalid/no-query'), '{}');
});

test('builds encoded query string from JSON including repeated array keys', () => {
  const qs = buildQueryString('{"q":"tea & coffee","tag":["offline","fast"],"page":2}');
  assert.equal(qs, 'q=tea%20%26%20coffee&tag=offline&tag=fast&page=2');
  assert.deepEqual(JSON.parse(transformQueryString(qs, 'Parse to JSON')), {
    q: 'tea & coffee',
    tag: ['offline', 'fast'],
    page: '2'
  });
});

test('rejects prototype pollution keys, malformed escapes, nested objects, and oversized inputs', () => {
  assert.throws(() => parseQueryString('__proto__=polluted&a=1'), /Unsafe parameter name/);
  assert.throws(() => parseQueryString('constructor=1'), /Unsafe parameter name/);
  assert.throws(() => buildQueryString('{"__proto__":"x"}'), /Unsafe parameter name/);
  assert.throws(() => parseQueryString('bad=%E0%A4%A'), /Malformed percent-encoding/);
  assert.throws(() => buildQueryString('{"nested":{"a":1}}'), /primitive or flat array/);
  assert.throws(() => buildQueryString('[1,2]'), /JSON root must be an object/);
  assert.throws(() => parseQueryString('a=' + 'x'.repeat(MAX_INPUT_BYTES)), /200,000 byte limit/);
  assert.throws(() => parseQueryString(42), TypeError);
});
