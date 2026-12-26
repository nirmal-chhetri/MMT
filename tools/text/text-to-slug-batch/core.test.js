const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates deduplicated kebab/snake batch slugs and mapping tables', () => {
  assert.equal(run('Hello World!\nHello World!', 'Kebab-case (unique)'), 'hello-world\nhello-world-2');
  assert.equal(run('Café Guide', 'Snake_case (unique)'), 'cafe_guide');
  assert.equal(run('My Post', 'Title -> slug table'), 'My Post -> my-post');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
