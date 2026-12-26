const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('dedents common whitespace and indents/outdents lines', () => {
  assert.equal(run('    a\n      b\n    c', 'Dedent (strip common indent)'), 'a\n  b\nc');
  assert.equal(run('a\n\nb', 'Indent 2 spaces'), '  a\n\n  b');
  assert.equal(run('  a\n    b', 'Outdent 2 spaces'), 'a\n  b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
