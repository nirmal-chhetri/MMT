const test = require('node:test');
const assert = require('node:assert/strict');
const { generateBulkIds, makeUuidV4, makeUuidV7, makeUlid, MAX_COUNT } = require('./core.js');
test('generates compliant RFC 9562 UUID v4, UUID v7, and Crockford ULIDs in multiple formats', () => {
  assert.match(makeUuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(makeUuidV7(), /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(makeUlid(), /^[0-9A-HJKMNP-TV-Z]{26}$/);
  const json = JSON.parse(generateBulkIds('4, json', 'UUID v7'));
  assert.equal(json.length, 4);
  assert.ok(json[0] < json[3]);
  assert.match(generateBulkIds('2, sql', 'ULID'), /^IN \('[0-9A-Z]{26}', '[0-9A-Z]{26}'\)$/);
});
test('rejects invalid counts and unknown formats', () => {
  assert.throws(() => generateBulkIds('0'), /between 1 and/);
  assert.throws(() => generateBulkIds(String(MAX_COUNT + 1)), /between 1 and/);
  assert.throws(() => generateBulkIds('5, xml'), /lines, json, csv, or sql/);
});
