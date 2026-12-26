const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts words alphabetically, by length, and per line', () => {
  assert.equal(run('pear apple fig', 'A to Z'), 'apple fig pear');
  assert.equal(run('pear apple fig', 'Z to A'), 'pear fig apple');
  assert.equal(run('pear apple fig', 'Shortest first'), 'fig pear apple');
  assert.equal(run('c a\nd b', 'Sort words per line (A to Z)'), 'a c\nb d');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
