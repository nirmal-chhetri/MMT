const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('normalizes phone numbers to RFC 3966 tel: and sms: links with safe HTML', () => {
  assert.equal(run('phone: +1 (555) 014-8920', 'tel: URI only'), 'tel:+15550148920');
  assert.equal(run('phone: +1 (555) 014-8920\nmessage: Hello world', 'sms: URI only'), 'sms:+15550148920?body=Hello%20world');
  assert.throws(() => run('phone: 12'), /3–15 digits/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
