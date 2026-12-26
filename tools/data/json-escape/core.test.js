const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('escapes and unescapes JSON strings preserving quotes, backslashes, and emoji', () => {
  const raw = 'a\n"b"\\c 🚀';
  const esc = run(raw, 'Escape (with quotes)');
  assert.equal(esc, JSON.stringify(raw));
  assert.equal(run(esc, 'Unescape JSON string'), raw);
  assert.equal(run(run(raw, 'Escape (inner only)'), 'Unescape JSON string'), raw);
  assert.throws(() => run('"bad\\q"', 'Unescape JSON string'), /Invalid escaped JSON string/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
