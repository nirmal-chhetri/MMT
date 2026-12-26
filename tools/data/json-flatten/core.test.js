const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('flattens and unflattens nested JSON while strictly blocking prototype pollution', () => {
  const src = { a: { b: 1, c: [10, 20] } };
  const flat = run(JSON.stringify(src), 'Flatten (dot notation)');
  assert.deepEqual(JSON.parse(flat), { 'a.b': 1, 'a.c.0': 10, 'a.c.1': 20 });
  assert.deepEqual(JSON.parse(run(flat, 'Unflatten to nested JSON')), src);
  assert.throws(() => run('{"__proto__.polluted":true}', 'Unflatten to nested JSON'), /Unsafe key/);
  assert.throws(() => run('{"a.constructor.prototype.x":1}', 'Unflatten to nested JSON'), /Unsafe key/);
  assert.throws(() => run('{"__proto__":{"x":1}}', 'Flatten (dot notation)'), /Unsafe key/);
  assert.throws(() => run('['.repeat(40) + '1' + ']'.repeat(40)), /32-level depth limit/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
