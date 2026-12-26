const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('creates sequential, lazy, and zero-padded Markdown ordered lists', () => {
  assert.equal(run('- first\n- second'), '1. first\n2. second');
  assert.equal(run('a\nb', 'Zero-padded (01. 02.)'), '01. a\n02. b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
