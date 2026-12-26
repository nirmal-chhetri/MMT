const test = require('node:test');
const assert = require('node:assert/strict');
const { redactText, luhnOk, MAX_INPUT_BYTES } = require('./core.js');
test('redacts emails, tokens, SSNs, IPv4s, phones, and Luhn-valid cards while ignoring non-Luhn numbers', () => {
  const sample = 'user=demo@example.invalid ip=198.51.100.7 tel=555-019-2834 tok=sk-synthetic1234567890 card=4111-1111-1111-1111 bad=4111-1111-1111-1112 ssn=123-45-6789';
  const r = redactText(sample);
  assert.equal(r.counts.emails, 1);
  assert.equal(r.counts.ipv4s, 1);
  assert.equal(r.counts.phones, 1);
  assert.equal(r.counts.tokens, 1);
  assert.equal(r.counts.cards, 1);
  assert.equal(r.counts.ssns, 1);
  assert.ok(r.text.includes('bad=4111-1111-1111-1112'));
  assert.ok(!r.text.includes('demo@example.invalid'));
  assert.equal(luhnOk('4111111111111111'), true);
});
test('rejects oversized input', () => {
  assert.throws(() => redactText('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
