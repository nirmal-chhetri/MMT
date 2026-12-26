const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('alternates letter casing while ignoring spaces and punctuation', () => {
  assert.equal(run('hello world!', 'Start lowercase (aLtErNaTiNg)'), 'hElLo WoRlD!');
  assert.equal(run('hello world!', 'Start uppercase (AlTeRnAtInG)'), 'HeLlO wOrLd!');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
