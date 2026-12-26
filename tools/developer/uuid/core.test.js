const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generateUuidV4,
  generateUuidV7,
  generateUlid,
  generateBatch,
  inspectId,
  MAX_INPUT_BYTES
} = require('./core.js');

test('generates valid RFC 9562 UUID v4 and v7', () => {
  const v4 = generateUuidV4();
  assert.match(v4, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  const fixedMs = Date.UTC(2026, 0, 15, 12, 30, 0, 123);
  const v7 = generateUuidV7(fixedMs);
  assert.match(v7, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const inspected = inspectId(v7);
  assert.equal(inspected.Version, 'v7');
  assert.equal(inspected['Timestamp (UTC)'], new Date(fixedMs).toISOString());
});

test('generates monotonic timestamp-prefixed ULIDs and inspects them', () => {
  const t1 = Date.UTC(2026, 5, 1, 0, 0, 0);
  const t2 = t1 + 5000;
  const u1 = generateUlid(t1);
  const u2 = generateUlid(t2);
  assert.match(u1, /^[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.ok(u1 < u2);
  assert.equal(inspectId(u1)['Timestamp (UTC)'], new Date(t1).toISOString());
});

test('supports batch options and enforces count and byte limits', () => {
  const batch = generateBatch({ version: 'v4', count: 3, uppercase: true, noHyphens: true });
  assert.equal(batch.length, 3);
  for (const item of batch) assert.match(item, /^[0-9A-F]{32}$/);

  assert.throws(() => generateBatch({ count: 101 }), /between 1 and 100/);
  assert.throws(() => inspectId('a'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
  assert.throws(() => inspectId('not-a-uuid'), /Unrecognized format/);
});

test('regression: enforces UUID v7 48-bit timestamp bound, strict hyphenation, and Crockford I/L/O aliases', () => {
  assert.throws(() => generateUuidV7(2 ** 48), /48 bits/);
  assert.throws(() => inspectId('550e8400-e29b41d4a716446655440000'), /Unrecognized format/);
  assert.equal(inspectId('550e8400e29b41d4a716446655440000').Version, 'v4');

  // Crockford Base32 aliases O->0, I/L->1 decode cleanly
  const ulid = inspectId('01ARZ3NDEKTSV4RRFFQ69G5FAO');
  assert.equal(ulid.Type, 'ULID');
});
