const test = require('node:test');
const assert = require('node:assert/strict');
const { toAsciiDomain, toUnicodeDomain, encodeLabel, decodeLabel, MAX_INPUT_BYTES } = require('./core.js');
test('matches RFC 3492 Punycode vectors and IDNA domain round-trips', () => {
  assert.equal(toAsciiDomain('münchen.de'), 'xn--mnchen-3ya.de');
  assert.equal(toUnicodeDomain('xn--mnchen-3ya.de'), 'münchen.de');
  assert.equal(toAsciiDomain('bücher.example'), 'xn--bcher-kva.example');
  assert.equal(toUnicodeDomain('xn--bcher-kva.example'), 'bücher.example');
  assert.equal(toAsciiDomain('日本語.jp'), 'xn--wgv71a119e.jp');
  assert.equal(toUnicodeDomain('xn--wgv71a119e.jp'), '日本語.jp');
  assert.equal(decodeLabel(encodeLabel('mañana')), 'mañana');
});
test('rejects invalid Punycode sequences and oversized input', () => {
  assert.throws(() => toUnicodeDomain('xn--!!!.com'), /Invalid Punycode/);
  assert.throws(() => decodeLabel('9'), /Truncated/);
  assert.throws(() => decodeLabel('9999999999'), /overflow/);
  assert.throws(() => toAsciiDomain('a'.repeat(MAX_INPUT_BYTES + 1)), /16,384 byte limit/);
});
