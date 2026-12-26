const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('escapes quotes, commas, and newlines per RFC 4180', () => {
  assert.equal(run('a "b", c'), '"a ""b"", c"');
  assert.equal(run('plain', 'Always wrap in quotes'), '"plain"');
  assert.equal(run('a,b\nc', 'Escape each line as a CSV cell'), '"a,b"\nc');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
