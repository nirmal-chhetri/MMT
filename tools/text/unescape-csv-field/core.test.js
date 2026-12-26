const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('unescapes RFC 4180 doubled quotes cleanly', () => {
  assert.equal(run('"a ""b"", c"'), 'a "b", c');
  assert.equal(run('"x"\n"y""z"', 'Unescape each line'), 'x\ny"z');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
