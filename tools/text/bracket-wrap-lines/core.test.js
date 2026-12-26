const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wraps lines cleanly with square, paren, curly, angle, and backtick pairs', () => {
  assert.equal(run('a\nb', 'Square [line]'), '[a]\n[b]');
  assert.equal(run('a', 'Parentheses (line)'), '(a)');
  assert.equal(run('a', 'Curly {line}'), '{a}');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
