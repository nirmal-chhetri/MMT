const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('centers lines relative to longest line or fixed column width', () => {
  assert.equal(run('hi\nhello!', 'Center to longest line'), '  hi\nhello!');
  assert.equal(run('ok', 'Center in 40 columns'), ' '.repeat(19) + 'ok');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
