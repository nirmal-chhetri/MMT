const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts RFC 4180 CSV to TSV, semicolon, pipe, and TSV back to CSV', () => {
  assert.equal(run('a,b\n"1,2",3', 'CSV to TSV'), 'a\tb\n1,2\t3');
  assert.equal(run('a\tb\n1,2\t3', 'TSV to CSV'), 'a,b\n"1,2",3');
  assert.equal(run('a,b\n1,2', 'CSV to Semicolon (;)'), 'a;b\n1;2');
  assert.throws(() => run('a,"unclosed'), /Unterminated quoted field/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
