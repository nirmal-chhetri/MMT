const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts LF to CRLF without doubling existing CRLFs', () => {
  assert.equal(run('a\nb\r\nc'), 'a\r\nb\r\nc');
  assert.ok(run('a\nb', 'Show escaped (\r\n visible)').includes('\\r\\n'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
