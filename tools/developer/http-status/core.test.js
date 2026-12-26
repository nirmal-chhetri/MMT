const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupStatus, formatStatusLookup, STATUSES, MAX_INPUT_BYTES } = require('./core.js');

test('looks up exact codes, status classes, and keywords across RFC 9110 statuses', () => {
  const teapot = lookupStatus('418');
  assert.equal(teapot.length, 1);
  assert.equal(teapot[0].phrase, "I'm a teapot");
  assert.equal(teapot[0].class, '4xx Client Error');

  const gw = lookupStatus('502');
  assert.equal(gw[0].phrase, 'Bad Gateway');

  const c4 = lookupStatus('4xx');
  assert.ok(c4.length >= 20 && c4.every(s => s.code >= 400 && s.code < 500));

  const kw = lookupStatus('timeout');
  assert.ok(kw.some(s => s.code === 408) && kw.some(s => s.code === 504));

  assert.equal(JSON.parse(formatStatusLookup('204', 'JSON'))[0].phrase, 'No Content');
  assert.ok(formatStatusLookup('', 'All codes').includes('200 OK'));
  assert.ok(STATUSES.length >= 55);
});

test('rejects unknown codes, unmatched keywords, and oversized queries', () => {
  assert.throws(() => lookupStatus('999'), /not a standard/);
  assert.throws(() => lookupStatus('zzznomatch'), /No HTTP status/);
  assert.throws(() => lookupStatus('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
