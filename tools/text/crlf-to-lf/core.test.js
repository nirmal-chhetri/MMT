const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('normalizes CRLF and CR to LF and counts ending types', () => {
  assert.equal(run('a\r\nb\rc'), 'a\nb\nc');
  assert.match(run('a\r\nb\nc', 'Inspect line ending counts'), /CRLF.*1[\s\S]*LF.*1/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
