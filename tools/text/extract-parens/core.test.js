const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts nested parentheses, brackets, and braces or strips parentheticals', () => {
  assert.equal(run('a (one (two)) and (three)', 'Parentheses (...)'), 'one (two)\nthree');
  assert.equal(run('x [k1] y [k2]', 'Square brackets [...]'), 'k1\nk2');
  assert.equal(run('Hello (aside) world.', 'Strip (...) from text'), 'Hello world.');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
