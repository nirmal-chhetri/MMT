const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectOui, MAX_INPUT_BYTES } = require('./core.js');
test('extracts OUI prefixes and identifies common virtualization/reserved OUIs', () => {
  const r = inspectOui('52:54:00:12:34:56');
  assert.equal(r.ouiColon, '52:54:00');
  assert.match(r.assignment, /QEMU/);
  assert.match(inspectOui('33:33:00:00:00:01').assignment, /IPv6 Multicast/);
  assert.equal(inspectOui('02-42-ac').locallyAdministered, true);
});
test('rejects invalid lengths and oversized input', () => {
  assert.throws(() => inspectOui('00:11'), /6-hex OUI .*12-hex MAC/);
  assert.throws(() => inspectOui('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
