const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('locates non-ASCII characters with exact line, column, and code points', () => {
  const out = run('ok\n€5');
  assert.match(out, /L2:1\s+U\+20AC/);
  assert.equal(run('pure ascii 123'), 'Pure ASCII — 0 non-ASCII characters found.');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
