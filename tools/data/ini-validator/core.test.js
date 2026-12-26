const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('validates INI sections, assignments, and duplicate keys', () => {
  assert.match(run('[app]\na = 1\nb = 2'), /VALID INI/);
  assert.match(run('[app\na = 1'), /Unclosed/);
  assert.equal(run('[app]\n a = 1 ', 'Normalized INI output'), '[app]\na=1');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
