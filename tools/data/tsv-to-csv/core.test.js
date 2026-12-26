const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts TSV to RFC 4180 comma or semicolon CSV', () => {
  assert.equal(run('a\tb\n1,2\t3'), 'a,b\n"1,2",3');
  assert.equal(run('a\tb\n1\t2', 'TSV to Semicolon CSV (EU Excel)'), 'a;b\n1;2');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
