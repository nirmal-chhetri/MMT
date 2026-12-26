const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('infers TypeScript interfaces, readonly interfaces, and type aliases safely', () => {
  const ts = run('{"id":1,"tags":["a"],"meta":{"ok":true}}', 'TypeScript interfaces');
  assert.ok(ts.includes('export interface Root'));
  assert.ok(ts.includes('id: number;'));
  assert.ok(ts.includes('tags: string[];'));
  assert.ok(ts.includes('export interface Meta'));
  assert.ok(run('{"a":1}', 'Readonly interfaces').includes('readonly a: number;'));
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
