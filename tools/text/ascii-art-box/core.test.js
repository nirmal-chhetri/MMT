const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('frames lines cleanly in Unicode, ASCII, and banner comment styles', () => {
  const box = run('Hi\nMMT', 'Classic ASCII (+-+)');
  assert.equal(box, '+-----+\n| Hi  |\n| MMT |\n+-----+');
  assert.ok(run('OK', 'Single Unicode (┌─┐)').startsWith('┌────┐'));
  assert.ok(run('OK', 'Code banner (/* */)').startsWith('/*******'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
