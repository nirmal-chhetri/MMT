const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('removes simple, modifier, ZWJ, and flag emoji or extracts them', () => {
  assert.equal(run('Fast 🚀👍🏽 tools! 🇺🇸', 'Remove emoji'), 'Fast tools!');
  assert.match(run('Hi 🚀✨', 'Extract emoji only'), /Count: 2/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
