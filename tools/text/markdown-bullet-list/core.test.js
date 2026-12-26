const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('formats lines into Markdown unordered lists replacing existing markers', () => {
  assert.equal(run('1. one\ntwo'), '- one\n- two');
  assert.equal(run('a\nb', 'Asterisk (* )'), '* a\n* b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
