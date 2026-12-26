const test = require('node:test');
const assert = require('node:assert/strict');
const { extractEmails, extractUrls, extractIpv4, extractEntities, MAX_INPUT_BYTES } = require('./core.js');

test('extracts and deduplicates emails, URLs, and valid IPv4 addresses', () => {
  const sample = 'Mail ada@example.invalid, ada@EXAMPLE.INVALID, bad..dot@example.invalid.\nVisit (https://mmt.invalid/a_(b)), http://local.test/x.\nIPs: 192.168.0.1, 10.0.0.1, 192.168.0.1, 256.0.0.1, 01.2.3.4, 1.2.3.4.5.';
  assert.deepEqual(extractEmails(sample), ['ada@example.invalid']);
  assert.deepEqual(extractUrls(sample), ['https://mmt.invalid/a_(b)', 'http://local.test/x']);
  assert.deepEqual(extractIpv4(sample), ['192.168.0.1', '10.0.0.1']);

  const all = extractEntities(sample, 'Extract all');
  assert.match(all, /Emails \(1\):/);
  assert.match(all, /URLs \(2\):/);
  assert.match(all, /IPv4 \(2\):/);
  assert.equal(extractEntities('nothing here', 'Extract all'), 'No matches found.');
});

test('runs in strictly linear time on adversarial ReDoS-like inputs', () => {
  const start = Date.now();
  const evil1 = 'a'.repeat(50000) + '@';
  const evil2 = 'a@' + 'b.'.repeat(25000) + '!';
  const evil3 = 'https://' + 'a'.repeat(50000);
  const evil4 = '1.'.repeat(25000);
  extractEntities(evil1, 'Extract all');
  extractEntities(evil2, 'Extract all');
  extractEntities(evil3, 'Extract all');
  extractEntities(evil4, 'Extract all');
  const elapsed = Date.now() - start;
  assert.ok(elapsed < 500, `Expected linear-time extraction (<500ms), took ${elapsed}ms`);
});

test('enforces byte limits and type safety', () => {
  assert.throws(() => extractEntities('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
  assert.throws(() => extractEntities(null), TypeError);
});
