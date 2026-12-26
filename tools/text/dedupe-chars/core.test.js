const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('collapses consecutive duplicate characters and deduplicates globally or per line', () => {
  assert.equal(run('Heeeellooo!!!', 'Collapse consecutive repeats'), 'Helo!');
  assert.equal(run('banana', 'Keep unique characters (per text)'), 'ban');
  assert.equal(run('aabb\nbbaa', 'Keep unique characters (per line)'), 'ab\nba');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
