const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts valid IPv6 addresses and expands compressed forms accurately', () => {
  const s = 'peer 2001:db8::1 and ::1 and time 12:34 and invalid 12345::1';
  assert.equal(run(s, 'Unique IPv6 addresses'), '2001:db8::1\n::1');
  assert.equal(run(s, 'Expanded full 32-hex form'), '2001:0db8:0000:0000:0000:0000:0000:0001\n0000:0000:0000:0000:0000:0000:0000:0001');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
