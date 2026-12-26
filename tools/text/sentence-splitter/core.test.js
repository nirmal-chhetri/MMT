const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('splits prose into sentences while keeping common abbreviations intact', () => {
  assert.equal(run('Dr. Smith arrived. Hello! How are you?'), 'Dr. Smith arrived.\nHello!\nHow are you?');
  assert.equal(run('One. Two!', 'Numbered sentences'), '1. One.\n2. Two!');
  assert.deepEqual(JSON.parse(run('A. B.', 'JSON array')), ['A.', 'B.']);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
