const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts between curly smart quotes and plain ASCII quotes', () => {
  const smart = run('"Hi..." it\'s -- local', 'Convert to smart quotes');
  assert.equal(smart, '“Hi…” it’s – local');
  assert.equal(run(smart, 'Straighten to ASCII'), '"Hi..." it\'s -- local');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
