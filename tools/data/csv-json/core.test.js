const test = require('node:test');
const assert = require('node:assert/strict');
const { csvToJson, jsonToCsv, convertCsvJson, MAX_INPUT_BYTES, MAX_OUTPUT_CHARS } = require('./core.js');

test('converts RFC 4180 CSV with quotes, commas, and newlines to JSON', () => {
  const csv = 'name,note\n"Ada, L.","Line 1\n""Quoted"""\nBob,Simple';
  const out = JSON.parse(csvToJson(csv));
  assert.deepEqual(out, [
    { name: 'Ada, L.', note: 'Line 1\n"Quoted"' },
    { name: 'Bob', note: 'Simple' }
  ]);
});

test('converts JSON array of objects to escaped CSV', () => {
  const json = JSON.stringify([
    { name: 'Ada', tags: ['a', 'b'], note: 'Hello, "world"' },
    { name: 'Grace', city: 'NYC' }
  ]);
  const csv = jsonToCsv(json);
  assert.equal(csv, 'name,tags,note,city\nAda,"[""a"",""b""]","Hello, ""world""",\nGrace,,,NYC');
});

test('blocks prototype pollution keys (__proto__, constructor, prototype)', () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    assert.throws(() => csvToJson(`${key},a\npolluted,1`), /Unsafe CSV column header/);
    assert.throws(() => jsonToCsv(`[{"${key}":"bad"}]`), /Unsafe key/);
  }
  assert.equal(({}).polluted, undefined);
});

test('rejects malformed CSV, non-array JSON, oversized input, and oversized output', () => {
  assert.throws(() => csvToJson('a,b\n"unterminated'), /Unterminated/);
  assert.throws(() => jsonToCsv('{"a":1}'), /array of objects/);
  assert.throws(() => convertCsvJson('a'.repeat(MAX_INPUT_BYTES + 1)), /500,000 byte limit/);

  // Output cap > 1,000,000 chars from compact CSV under 500 KB
  const manyRows = 'a,b,c,d,e,f,g,h\n' + '1,2,3,4,5,6,7,8\n'.repeat(16000);
  assert.ok(Buffer.byteLength(manyRows, 'utf8') <= MAX_INPUT_BYTES);
  assert.throws(() => csvToJson(manyRows), /1,000,000 character limit/);
});

test('regression: fails fast on CSV and JSON-to-CSV memory-amplification bombs', () => {
  const wideHeader = Array.from({ length: 400 }, (_, i) => 'c' + i).join(',') + '\n';
  const csvBomb = wideHeader + 'x\n'.repeat(5000);
  const t0 = Date.now();
  assert.throws(() => csvToJson(csvBomb), /1,000,000 character limit/);
  assert.ok(Date.now() - t0 < 500, 'csvToJson amplification should fail fast');

  const wideObj = Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['k' + i, 1]));
  const sparseJson = JSON.stringify([wideObj, ...Array.from({ length: 5000 }, () => ({}))]);
  const t1 = Date.now();
  assert.throws(() => jsonToCsv(sparseJson), /1,000,000 character limit/);
  assert.ok(Date.now() - t1 < 500, 'jsonToCsv amplification should fail fast');
});
